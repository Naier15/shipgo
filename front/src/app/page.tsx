"use client";

import { useState, useEffect, useRef } from "react";
import Navbar from "@/components/Navbar";
import ServiceSection from "@/components/ServiceSection";
import FiltersSidebar from "@/components/FiltersSidebar";
import CategoriesSidebar from "@/components/CategoriesSidebar";


export default function Home() {
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [appliedCategoryIds, setAppliedCategoryIds] = useState<number[] | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia(`(max-width: 1023px)`);
    const update = () => setIsMobile(mql.matches);
    update();
    if (!mql.matches) {
      setIsFiltersOpen(true);
      setIsCategoriesOpen(true);
    }
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const element = contentRef.current;
    if (!element) return;

    const handleScroll = () => {
      setIsScrolled(element.scrollTop > 10);
    };

    element.addEventListener("scroll", handleScroll);

    return () => {
      element.removeEventListener("scroll", handleScroll);
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const query = params.get("q")?.trim() ?? "";
    setSearchQuery(query);
    if (query.length > 0) {
      setAppliedCategoryIds(null);
    }
  }, []);

  // На мобильных браузерах иначе скроллится весь document (резиновая прокрутка тянет navbar).
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prev = {
      htmlOverflow: html.style.overflow,
      bodyOverflow: body.style.overflow,
      htmlOverscroll: html.style.overscrollBehavior,
      bodyOverscroll: body.style.overscrollBehavior,
    };

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overscrollBehavior = "none";

    return () => {
      html.style.overflow = prev.htmlOverflow;
      body.style.overflow = prev.bodyOverflow;
      html.style.overscrollBehavior = prev.htmlOverscroll;
      body.style.overscrollBehavior = prev.bodyOverscroll;
    };
  }, []);

  return (
    <div className="fixed inset-0 z-0 flex min-h-0 flex-col overflow-hidden bg-b-first">
      {/* Navbar */}
      <Navbar
        isScrolled={isScrolled}
        searchQuery={searchQuery}
        onSearchSubmit={(query) => {
          setSearchQuery(query);
          setAppliedCategoryIds(null);
        }}
        onLogoClick={() => {
          contentRef.current?.scrollTo({
            top: 0,
            behavior: "smooth",
          });
        }}
      />

      <div className="flex min-h-0 flex-1 mt-1 overflow-x-hidden bg-b-second">
        {/* Категории */}
        <CategoriesSidebar
          isOpen={isCategoriesOpen}
          isMobile={isMobile}
          onClose={() => setIsCategoriesOpen(false)}
          appliedCategoryIds={appliedCategoryIds}
          onApply={(categoryIds) => {
            setAppliedCategoryIds(
              categoryIds === null || categoryIds.length === 0 ? null : categoryIds,
            );
          }}
        />

        {/* ОСНОВНОЙ КОНТЕНТ: скролл только внутри ServiceSection */}
        <div className="flex min-h-0 flex-1 flex-col overflow-x-hidden">
          <ServiceSection
            scrollRef={contentRef}
            searchQuery={searchQuery}
            appliedCategoryIds={appliedCategoryIds}
            isCategoriesOpen={isCategoriesOpen}
            onCategoriesClick={() => setIsCategoriesOpen(!isCategoriesOpen)}
            isFiltersOpen={isFiltersOpen}
            onFiltersClick={() => setIsFiltersOpen(!isFiltersOpen)}
            isMobile={isMobile}
          />
        </div>

        {/* ФИЛЬТРФЫ */}
        {/* <FiltersSidebar
          isMobile={isMobile}
          isOpen={isFiltersOpen}
          onClose={() => setIsFiltersOpen(false)}
        /> */}
      </div>
    </div>
  );
}
