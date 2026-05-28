"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import { DocumentEmptyState } from "@/components/document/Viewer";

const MIN_SCALE = 1;
const MAX_SCALE = 5;
const ZOOM_FACTOR = 1.15;

type DocumentFullscreenViewerProps = {
  src: string;
  alt: string;
  hasPrev?: boolean;
  hasNext?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  onClose: () => void;
};

function useDocumentBody(): HTMLElement | null {
  return useSyncExternalStore(
    () => () => {},
    () => document.body,
    () => null,
  );
}

export default function DocumentFullscreenViewer({
  src,
  alt,
  hasPrev = false,
  hasNext = false,
  onPrev,
  onNext,
  onClose,
}: DocumentFullscreenViewerProps) {
  const [scale, setScale] = useState(1);
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);
  const viewportRef = useRef<HTMLDivElement>(null);
  const gestureSurfaceRef = useRef<HTMLDivElement>(null);
  const scaleRef = useRef(1);
  const txRef = useRef(0);
  const tyRef = useRef(0);
  const pinchRef = useRef<{ dist: number; scale: number } | null>(null);
  const touchLastRef = useRef<{ x: number; y: number } | null>(null);
  const pointerLastRef = useRef<{ x: number; y: number } | null>(null);
  const draggingPointerRef = useRef(false);
  const portalEl = useDocumentBody();
  const isPdf = decodeURIComponent(src).toLowerCase().includes(".pdf");
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [src]);

  useEffect(() => {
    scaleRef.current = scale;
  }, [scale]);

  useEffect(() => {
    txRef.current = tx;
  }, [tx]);

  useEffect(() => {
    tyRef.current = ty;
  }, [ty]);

  const applyZoomAtViewportPoint = useCallback((sNew: number, ox: number, oy: number) => {
    const sOld = scaleRef.current;
    const clamped = Math.min(MAX_SCALE, Math.max(MIN_SCALE, sNew));
    if (Math.abs(sOld - clamped) < 1e-9) return;
    const tx0 = txRef.current;
    const ty0 = tyRef.current;
    setScale(clamped);
    if (clamped <= MIN_SCALE) {
      setTx(0);
      setTy(0);
      return;
    }
    setTx(ox - (ox - tx0) * (clamped / sOld));
    setTy(oy - (oy - ty0) * (clamped / sOld));
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const ox = e.clientX - rect.left;
      const oy = e.clientY - rect.top;
      const factor = e.deltaY > 0 ? 1 / ZOOM_FACTOR : ZOOM_FACTOR;
      const sOld = scaleRef.current;
      const sNew = Math.min(MAX_SCALE, Math.max(MIN_SCALE, sOld * factor));
      applyZoomAtViewportPoint(sNew, ox, oy);
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [applyZoomAtViewportPoint]);

  useEffect(() => {
    const el = gestureSurfaceRef.current;
    if (!el) return;
    const preventOverscroll = (e: TouchEvent) => {
      if (e.touches.length > 1 || scaleRef.current > MIN_SCALE) {
        e.preventDefault();
      }
    };
    el.addEventListener("touchmove", preventOverscroll, { passive: false });
    return () => el.removeEventListener("touchmove", preventOverscroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && hasPrev) onPrev?.();
      if (e.key === "ArrowRight" && hasNext) onNext?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hasNext, hasPrev, onClose, onNext, onPrev]);

  const zoomIn = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const r = vp.getBoundingClientRect();
    const sOld = scaleRef.current;
    const sNew = Math.min(MAX_SCALE, sOld * ZOOM_FACTOR);
    applyZoomAtViewportPoint(sNew, r.width / 2, r.height / 2);
  }, [applyZoomAtViewportPoint]);

  const zoomOut = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const r = vp.getBoundingClientRect();
    const sOld = scaleRef.current;
    const sNew = Math.max(MIN_SCALE, sOld / ZOOM_FACTOR);
    applyZoomAtViewportPoint(sNew, r.width / 2, r.height / 2);
  }, [applyZoomAtViewportPoint]);

  const resetView = useCallback(() => {
    setScale(1);
    setTx(0);
    setTy(0);
  }, []);

  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const d = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY,
      );
      pinchRef.current = { dist: d, scale: scaleRef.current };
      touchLastRef.current = null;
      return;
    }
    if (e.touches.length === 1 && scaleRef.current > MIN_SCALE) {
      pinchRef.current = null;
      touchLastRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
    }
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchRef.current && viewportRef.current) {
      e.preventDefault();
      const vp = viewportRef.current.getBoundingClientRect();
      const ox = (e.touches[0].clientX + e.touches[1].clientX) / 2 - vp.left;
      const oy = (e.touches[0].clientY + e.touches[1].clientY) / 2 - vp.top;
      const d = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY,
      );
      const next = pinchRef.current.scale * (d / pinchRef.current.dist);
      applyZoomAtViewportPoint(next, ox, oy);
      return;
    }
    if (e.touches.length === 1 && touchLastRef.current && scaleRef.current > MIN_SCALE) {
      e.preventDefault();
      const last = touchLastRef.current;
      const cx = e.touches[0].clientX;
      const cy = e.touches[0].clientY;
      const dx = cx - last.x;
      const dy = cy - last.y;
      touchLastRef.current = { x: cx, y: cy };
      setTx((t) => t + dx);
      setTy((t) => t + dy);
    }
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length < 2) {
      pinchRef.current = null;
    }
    if (e.touches.length === 0) {
      touchLastRef.current = null;
    } else if (e.touches.length === 1 && scaleRef.current > MIN_SCALE) {
      touchLastRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    if (scaleRef.current <= MIN_SCALE) return;
    draggingPointerRef.current = true;
    pointerLastRef.current = { x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    if (!draggingPointerRef.current || !pointerLastRef.current) return;
    const last = pointerLastRef.current;
    const dx = e.clientX - last.x;
    const dy = e.clientY - last.y;
    pointerLastRef.current = { x: e.clientX, y: e.clientY };
    setTx((t) => t + dx);
    setTy((t) => t + dy);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    draggingPointerRef.current = false;
    pointerLastRef.current = null;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  const ui = (
    <div
      className="fixed inset-0 z-300 flex max-h-dvh flex-col bg-black/95"
      role="dialog"
      aria-modal="true"
      aria-label="Просмотр документа"
      style={{
        paddingTop: "max(0.5rem, env(safe-area-inset-top))",
        paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))",
        paddingLeft: "max(0.5rem, env(safe-area-inset-left))",
        paddingRight: "max(0.5rem, env(safe-area-inset-right))",
      }}
    >
      <div className="relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-2 bg-black/95 pb-2">
        <div className="flex min-w-0 flex-1 items-center gap-1">
          {isPdf ? (
            <span className="rounded-full px-3 py-2 text-sm text-w-first/80">
              {alt || "PDF документ"}
            </span>
          ) : (
            <>
              <button
                type="button"
                onClick={zoomOut}
                disabled={scale <= MIN_SCALE}
                className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-w-first transition-colors hover:bg-white/10 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-y-first"
                aria-label="Уменьшить"
              >
                <ZoomOut className="size-6" />
              </button>
              <button
                type="button"
                onClick={resetView}
                className="min-h-11 shrink-0 rounded-full px-3 text-sm text-w-first transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-y-first"
                aria-label="Сбросить масштаб и положение"
              >
                {Math.round(scale * 100)}%
              </button>
              <button
                type="button"
                onClick={zoomIn}
                disabled={scale >= MAX_SCALE}
                className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-w-first transition-colors hover:bg-white/10 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-y-first"
                aria-label="Увеличить"
              >
                <ZoomIn className="size-6" />
              </button>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="flex min-h-12 min-w-12 shrink-0 items-center justify-center rounded-full text-w-first transition-colors hover:bg-white/15 active:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-y-first"
          aria-label="Закрыть"
        >
          <X className="size-8" strokeWidth={2.5} />
        </button>
      </div>

      <div ref={viewportRef} className={`relative z-0 min-h-0 flex-1 ${isPdf ? "overflow-auto" : "touch-none overflow-hidden"}`}>
        {hasPrev ? (
          <button
            type="button"
            onClick={onPrev}
            className="absolute top-1/2 left-2 z-20 -translate-y-1/2 rounded-full bg-black/50 p-2 text-w-first transition-colors hover:bg-black/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-y-first"
            aria-label="Предыдущий документ"
          >
            <ChevronLeft className="size-6" />
          </button>
        ) : null}
        {hasNext ? (
          <button
            type="button"
            onClick={onNext}
            className="absolute top-1/2 right-2 z-20 -translate-y-1/2 rounded-full bg-black/50 p-2 text-w-first transition-colors hover:bg-black/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-y-first"
            aria-label="Следующий документ"
          >
            <ChevronRight className="size-6" />
          </button>
        ) : null}
        {isPdf ? (
          <iframe
            src={src}
            title={alt || "PDF документ"}
            className="h-full w-full rounded-xl bg-white"
          />
        ) : (
          <div
            ref={gestureSurfaceRef}
            role="presentation"
            className={`flex h-full w-full items-center justify-center ${scale > MIN_SCALE ? "cursor-grab touch-none active:cursor-grabbing" : ""}`}
            style={{
              transform: `translate(${tx}px, ${ty}px) scale(${scale})`,
              transformOrigin: "0 0",
              touchAction: "none",
            }}
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
            onTouchCancel={onTouchEnd}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            {imageFailed ? (
              <DocumentEmptyState isFullscreen className="min-h-[40dvh] w-full" />
            ) : (
              <img
                src={src}
                alt={alt}
                draggable={false}
                className="max-h-[calc(100dvh-8rem)] max-w-[min(100%,100vw)] select-none object-contain"
                onError={() => setImageFailed(true)}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );

  if (!portalEl) return null;
  return createPortal(ui, portalEl);
}
