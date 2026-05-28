"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

const SHOW_ICON_AT_PX = 50;
const REFRESH_AT_PX = 120;
const MAX_PULL_PX = 120;
const PULL_RESISTANCE = 0.5;
const ACTIVATION_DELTA_PX = 6;
const REFRESH_SPIN_DELAY_MS = 1000;
const SCROLL_TOP_THRESHOLD = 1;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isScrollableY(element: HTMLElement): boolean {
  if (element.scrollHeight <= element.clientHeight + SCROLL_TOP_THRESHOLD) {
    return false;
  }
  const { overflowY } = getComputedStyle(element);
  return overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay";
}

function isScrollAreaAtTop(element: HTMLElement): boolean {
  return element.scrollTop <= SCROLL_TOP_THRESHOLD;
}

function isWindowAtTop(): boolean {
  return (
    window.scrollY <= SCROLL_TOP_THRESHOLD
    && document.documentElement.scrollTop <= SCROLL_TOP_THRESHOLD
    && document.body.scrollTop <= SCROLL_TOP_THRESHOLD
  );
}

/** Pull-to-refresh только если корень и все вложенные скроллы в самом верху. */
function isPullToRefreshAllowed(
  scrollRoot: HTMLElement,
  touchTarget: EventTarget | null,
): boolean {
  if (!isWindowAtTop()) return false;
  if (!isScrollAreaAtTop(scrollRoot)) return false;

  for (const node of scrollRoot.querySelectorAll<HTMLElement>("*")) {
    if (!isScrollableY(node)) continue;
    if (!isScrollAreaAtTop(node)) return false;
  }

  if (touchTarget instanceof HTMLElement) {
    let node: HTMLElement | null = touchTarget;
    while (node && node !== scrollRoot) {
      if (isScrollableY(node) && !isScrollAreaAtTop(node)) {
        return false;
      }
      node = node.parentElement;
    }
  }

  return true;
}

type UsePullToRefreshOptions = {
  onRefresh: () => Promise<unknown>;
  enabled?: boolean;
};

function applyPullResistance(rawDistance: number): number {
  if (rawDistance <= 0) return 0;
  return Math.min(MAX_PULL_PX, rawDistance * PULL_RESISTANCE);
}

export function usePullToRefresh(
  scrollRef: RefObject<HTMLDivElement | null>,
  { onRefresh, enabled = true }: UsePullToRefreshOptions,
) {
  const [pullDistance, setPullDistance] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const touchStartY = useRef<number | null>(null);
  const startedAtTopRef = useRef(false);
  const isPullActive = useRef(false);
  const pullDistanceRef = useRef(0);
  const isRefreshingRef = useRef(false);
  const rafId = useRef<number | null>(null);

  const cancelRaf = useCallback(() => {
    if (rafId.current !== null) {
      cancelAnimationFrame(rafId.current);
      rafId.current = null;
    }
  }, []);

  const commitPullDistance = useCallback((distance: number) => {
    pullDistanceRef.current = distance;
    cancelRaf();
    rafId.current = requestAnimationFrame(() => {
      setPullDistance(distance);
      rafId.current = null;
    });
  }, [cancelRaf]);

  const resetPull = useCallback(() => {
    cancelRaf();
    pullDistanceRef.current = 0;
    setPullDistance(0);
    setIsDragging(false);
    isPullActive.current = false;
    startedAtTopRef.current = false;
    touchStartY.current = null;
  }, [cancelRaf]);

  const triggerRefresh = useCallback(async () => {
    if (isRefreshingRef.current) return;
    isRefreshingRef.current = true;
    setIsRefreshing(true);
    setIsDragging(false);
    commitPullDistance(REFRESH_AT_PX);
    try {
      await delay(REFRESH_SPIN_DELAY_MS);
      await onRefresh();
    } finally {
      isRefreshingRef.current = false;
      setIsRefreshing(false);
      resetPull();
      scrollRef.current?.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [commitPullDistance, onRefresh, resetPull, scrollRef]);

  useEffect(() => {
    isRefreshingRef.current = isRefreshing;
  }, [isRefreshing]);

  useEffect(() => {
    if (!enabled) return;
    const element = scrollRef.current;
    if (!element) return;

    const handleTouchStart = (event: TouchEvent) => {
      startedAtTopRef.current = false;
      if (isRefreshingRef.current) return;
      if (!isPullToRefreshAllowed(element, event.target)) {
        touchStartY.current = null;
        return;
      }
      startedAtTopRef.current = true;
      touchStartY.current = event.touches[0]?.clientY ?? null;
      isPullActive.current = false;
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (!startedAtTopRef.current || touchStartY.current === null || isRefreshingRef.current) return;

      if (!isPullToRefreshAllowed(element, event.target)) {
        if (isPullActive.current) resetPull();
        startedAtTopRef.current = false;
        return;
      }

      const currentY = event.touches[0]?.clientY ?? touchStartY.current;
      const rawDistance = currentY - touchStartY.current;

      if (!isPullActive.current) {
        if (rawDistance <= ACTIVATION_DELTA_PX) return;
        isPullActive.current = true;
        setIsDragging(true);
      }

      if (rawDistance > 0) {
        event.preventDefault();
      }

      commitPullDistance(applyPullResistance(rawDistance));
    };

    const handleTouchEnd = () => {
      if (!isPullActive.current || isRefreshingRef.current) {
        resetPull();
        return;
      }

      const distance = pullDistanceRef.current;
      if (distance >= REFRESH_AT_PX) {
        void triggerRefresh();
        return;
      }

      resetPull();
    };

    element.addEventListener("touchstart", handleTouchStart, { passive: true });
    element.addEventListener("touchmove", handleTouchMove, { passive: false });
    element.addEventListener("touchend", handleTouchEnd);
    element.addEventListener("touchcancel", handleTouchEnd);

    return () => {
      cancelRaf();
      element.removeEventListener("touchstart", handleTouchStart);
      element.removeEventListener("touchmove", handleTouchMove);
      element.removeEventListener("touchend", handleTouchEnd);
      element.removeEventListener("touchcancel", handleTouchEnd);
    };
  }, [cancelRaf, commitPullDistance, enabled, resetPull, scrollRef, triggerRefresh]);

  const showIcon = pullDistance >= SHOW_ICON_AT_PX || isRefreshing;
  const iconProgress = isRefreshing
    ? 1
    : Math.min(1, Math.max(0, (pullDistance - SHOW_ICON_AT_PX) / (REFRESH_AT_PX - SHOW_ICON_AT_PX)));
  const iconSizePx = 20 + iconProgress * 28;
  const iconOpacity = isRefreshing
    ? 1
    : Math.min(1, Math.max(0, (pullDistance - SHOW_ICON_AT_PX + 10) / 30));

  return {
    pullDistance: isRefreshing ? REFRESH_AT_PX : pullDistance,
    showIcon,
    iconSizePx,
    iconOpacity,
    isDragging,
    isRefreshing,
    refreshThreshold: REFRESH_AT_PX,
  };
}
