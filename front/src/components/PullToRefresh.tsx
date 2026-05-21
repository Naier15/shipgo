"use client";

import { Loader2 } from "lucide-react";
import { type ReactNode, type RefObject } from "react";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { cn } from "@/lib/utils";

export type PullToRefreshState = {
  isRefreshing: boolean;
  isDragging: boolean;
};

type PullToRefreshProps = {
  scrollRef: RefObject<HTMLDivElement | null>;
  onRefresh: () => Promise<unknown>;
  enabled?: boolean;
  className?: string;
  contentClassName?: string;
  children: ReactNode | ((state: PullToRefreshState) => ReactNode);
};

export function PullToRefresh({
  scrollRef,
  onRefresh,
  enabled = true,
  className,
  contentClassName,
  children,
}: PullToRefreshProps) {
  const {
    pullDistance,
    showIcon,
    iconSizePx,
    iconOpacity,
    isDragging,
    isRefreshing,
    refreshThreshold,
  } = usePullToRefresh(scrollRef, { onRefresh, enabled });

  const isReadyToRefresh =
    isRefreshing || (pullDistance >= refreshThreshold && pullDistance > 0);
  const iconTranslateY = isRefreshing
    ? Math.max(0, refreshThreshold - iconSizePx)
    : Math.max(0, pullDistance - iconSizePx);
  const pullTransition = isDragging ? "none" : "transform 0.28s cubic-bezier(0.4, 0, 0.2, 1)";
  const childState: PullToRefreshState = { isRefreshing, isDragging };
  const renderedChildren = typeof children === "function" ? children(childState) : children;

  return (
    <div
      ref={scrollRef}
      className={cn(
        "relative touch-pan-y overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch]",
        isDragging && "overscroll-y-none",
        className,
      )}
    >
      {showIcon ? (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-50 flex justify-center"
          aria-hidden={!showIcon}
        >
          <div
            className="flex justify-center"
            style={{
              transform: iconTranslateY > 0 ? `translateY(${iconTranslateY}px)` : undefined,
              transition: isDragging || isRefreshing ? "none" : "transform 0.28s ease",
            }}
          >
            <Loader2
              className={cn(
                "shrink-0",
                isReadyToRefresh ? "text-y-first" : "text-w-second",
                isRefreshing && "animate-spin",
              )}
              style={{
                width: iconSizePx,
                height: iconSizePx,
                opacity: iconOpacity,
                transition: isDragging || isRefreshing ? "none" : "opacity 0.28s ease",
              }}
              aria-label={isRefreshing ? "Обновление" : "Потяните для обновления"}
            />
          </div>
        </div>
      ) : null}

      <div
        className={contentClassName}
        style={{
          transform: pullDistance > 0 || isRefreshing ? `translate3d(0, ${pullDistance}px, 0)` : undefined,
          transition: pullTransition,
        }}
      >
        {renderedChildren}
      </div>
    </div>
  );
}
