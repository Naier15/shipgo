"use client";

import { useEffect, useRef, useState } from "react";

export function useScrollContainerRef(threshold = 10) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;

    const handleScroll = () => {
      setIsScrolled(element.scrollTop > threshold);
    };

    handleScroll();
    element.addEventListener("scroll", handleScroll, { passive: true });
    return () => element.removeEventListener("scroll", handleScroll);
  }, [threshold]);

  const scrollToTop = (behavior: ScrollBehavior = "smooth") => {
    scrollRef.current?.scrollTo({ top: 0, behavior });
  };

  return { scrollRef, isScrolled, scrollToTop };
}
