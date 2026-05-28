"use client";

import { type ReactNode } from "react";
import Navbar from "@/components/header/Navbar";
import { PullToRefresh } from "@/components/header/PullToRefresh";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { useScrollContainerRef } from "@/hooks/useScrollContainerRef";
import { cn } from "@/lib/utils";

type AppPageShellProps = {
  children: ReactNode;
  searchQuery?: string;
  onSearchSubmit?: (query: string) => void;
  onLogoClick?: () => void;
  onRefresh?: () => Promise<unknown>;
  pullToRefreshEnabled?: boolean;
  pullToRefreshClassName?: string;
  contentClassName?: string;
  className?: string;
};

export function AppPageShell({
  children,
  searchQuery,
  onSearchSubmit,
  onLogoClick,
  onRefresh,
  pullToRefreshEnabled = true,
  pullToRefreshClassName,
  contentClassName,
  className,
}: AppPageShellProps) {
  useBodyScrollLock();
  const { scrollRef, isScrolled, scrollToTop } = useScrollContainerRef();

  const handleLogoClick = () => {
    if (onLogoClick) {
      onLogoClick();
      return;
    }
    scrollToTop();
  };

  const body = onRefresh ? (
    <PullToRefresh
      scrollRef={scrollRef}
      onRefresh={onRefresh}
      enabled={pullToRefreshEnabled}
      className={cn("min-h-0 flex-1", pullToRefreshClassName)}
    >
      {children}
    </PullToRefresh>
  ) : (
    <div
      ref={scrollRef}
      className={cn(
        "min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch]",
        pullToRefreshClassName,
      )}
    >
      {children}
    </div>
  );

  return (
    <div className={cn("fixed inset-0 z-0 flex min-h-0 flex-col overflow-hidden bg-b-first", className)}>
      <Navbar
        isScrolled={isScrolled}
        searchQuery={searchQuery}
        onSearchSubmit={onSearchSubmit}
        onLogoClick={handleLogoClick}
      />
      <div className={cn("flex min-h-0 flex-1 flex-col overflow-x-hidden bg-b-second", contentClassName)}>
        {body}
      </div>
    </div>
  );
}

export function useAppPageScroll() {
  return useScrollContainerRef();
}
