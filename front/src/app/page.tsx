"use client";

import { useState, useEffect } from "react";
import Navbar from "@/components/header/Navbar";
import ServiceSection from "@/components/catalog/ServiceSection";
import CategoriesSidebar from "@/components/catalog/CategoriesSidebar";
import FiltersSidebar from "@/components/catalog/FiltersSidebar";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { useScrollContainerRef } from "@/hooks/useScrollContainerRef";

export default function Home() {
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [appliedCategoryIds, setAppliedCategoryIds] = useState<number[] | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const { scrollRef, isScrolled, scrollToTop } = useScrollContainerRef();

  useBodyScrollLock();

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
    const params = new URLSearchParams(window.location.search);
    const query = params.get("q")?.trim() ?? "";
    setSearchQuery(query);
    if (query.length > 0) {
      setAppliedCategoryIds(null);
    }
  }, []);

  return (
    <div className="fixed inset-0 z-0 flex min-h-0 flex-col overflow-hidden bg-b-first">
      <Navbar
        isScrolled={isScrolled}
        searchQuery={searchQuery}
        onSearchSubmit={(query) => {
          setSearchQuery(query);
          setAppliedCategoryIds(null);
        }}
        onLogoClick={() => scrollToTop()}
      />

      <div className="mt-1 flex min-h-0 flex-1 overflow-x-hidden bg-b-second">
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

        <div className="flex min-h-0 flex-1 flex-col overflow-x-hidden">
          <ServiceSection
            scrollRef={scrollRef}
            searchQuery={searchQuery}
            appliedCategoryIds={appliedCategoryIds}
            isCategoriesOpen={isCategoriesOpen}
            onCategoriesClick={() => setIsCategoriesOpen(!isCategoriesOpen)}
            isFiltersOpen={isFiltersOpen}
            onFiltersClick={() => setIsFiltersOpen(!isFiltersOpen)}
            isMobile={isMobile}
          />
        </div>

        <FiltersSidebar
          isMobile={isMobile}
          isOpen={isFiltersOpen}
          onClose={() => setIsFiltersOpen(false)}
        />
      </div>
    </div>
  );
}
