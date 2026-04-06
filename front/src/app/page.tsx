"use client";

import { useState, useEffect, useRef } from "react";
import Navbar from "@/components/Navbar";
import ServiceSection from "@/components/ServiceSection";
import FiltersSidebar from "@/components/FiltersSidebar";
import CategoriesSidebar from "@/components/CategoriesSidebar";


export default function Home() {
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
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

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      {/* Navbar */}
      <Navbar
        isScrolled={isScrolled}
        onLogoClick={() => {
          contentRef.current?.scrollTo({
            top: 0,
            behavior: "smooth",
          });
        }}
      />

      <div className="flex flex-1 mt-2 overflow-hidden bg-b-second">
        {/* Категории */}
        <CategoriesSidebar
          isOpen={isCategoriesOpen}
          isMobile={isMobile}
          onClose={() => setIsCategoriesOpen(false)}
        />

        {/* ОСНОВНОЙ КОНТЕНТ */}
        <div
          ref={contentRef}
          className={`flex-1 overflow-y-auto ${(isCategoriesOpen || isFiltersOpen) && "overflow-x-hidden"}`}
        >
          <ServiceSection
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
