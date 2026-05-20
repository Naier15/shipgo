"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

const SHOW_ICON_AT_PX = 50;
const REFRESH_AT_PX = 120;
const MAX_PULL_PX = 180;

type UsePullToRefreshOptions = {
  onRefresh: () => Promise<unknown>;
  enabled?: boolean;
};

export function usePullToRefresh(
  scrollRef: RefObject<HTMLDivElement | null>,
  { onRefresh, enabled = true }: UsePullToRefreshOptions,
) {
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const touchStartY = useRef<number | null>(null);
  const isDragging = useRef(false);
  const pullDistanceRef = useRef(0);

  const resetPull = useCallback(() => {
    pullDistanceRef.current = 0;
    setPullDistance(0);
    isDragging.current = false;
    touchStartY.current = null;
  }, []);

  const triggerRefresh = useCallback(async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setPullDistance(REFRESH_AT_PX);
    try {
      await onRefresh();
    } finally {
      setIsRefreshing(false);
      resetPull();
      scrollRef.current?.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [isRefreshing, onRefresh, resetPull, scrollRef]);

  useEffect(() => {
    if (!enabled) return;
    const element = scrollRef.current;
    if (!element) return;

    const handleTouchStart = (event: TouchEvent) => {
      if (isRefreshing || element.scrollTop > 0) return;
      touchStartY.current = event.touches[0]?.clientY ?? null;
      isDragging.current = touchStartY.current !== null;
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (!isDragging.current || touchStartY.current === null || isRefreshing) return;
      if (element.scrollTop > 0) {
        resetPull();
        return;
      }

      const currentY = event.touches[0]?.clientY ?? touchStartY.current;
      const distance = Math.max(0, Math.min(MAX_PULL_PX, currentY - touchStartY.current));
      if (distance > 0) {
        event.preventDefault();
      }
      pullDistanceRef.current = distance;
      setPullDistance(distance);
    };

    const handleTouchEnd = () => {
      if (!isDragging.current || isRefreshing) {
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
      element.removeEventListener("touchstart", handleTouchStart);
      element.removeEventListener("touchmove", handleTouchMove);
      element.removeEventListener("touchend", handleTouchEnd);
      element.removeEventListener("touchcancel", handleTouchEnd);
    };
  }, [enabled, isRefreshing, resetPull, scrollRef, triggerRefresh]);

  const showIcon = pullDistance >= SHOW_ICON_AT_PX || isRefreshing;
  const iconProgress = isRefreshing
    ? 1
    : Math.min(1, Math.max(0, (pullDistance - SHOW_ICON_AT_PX) / (MAX_PULL_PX - SHOW_ICON_AT_PX)));
  const iconSizePx = 20 + iconProgress * 36;

  return {
    pullDistance: isRefreshing ? REFRESH_AT_PX : pullDistance,
    showIcon,
    iconSizePx,
    isRefreshing,
    refreshThreshold: REFRESH_AT_PX,
  };
}
