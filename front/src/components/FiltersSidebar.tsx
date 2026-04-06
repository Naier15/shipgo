"use client";

import { motion } from "framer-motion";
import { useRef } from "react";
import FilterSection from "@/components/FilterSection";


const FiltersSidebar = (
  props: {
    isMobile: boolean;
    isOpen: boolean;
    onClose: () => void;
  }
) => {
  const sidebarWidth = props.isMobile ? "80vw" : 280;
  const SWIPE_THRESHOLD = 50;
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const isTracking = useRef(false);

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (!props.isOpen || !props.isMobile) return;

    const touch = event.touches[0];
    touchStartX.current = touch.clientX;
    touchStartY.current = touch.clientY;
    isTracking.current = true;
  };

  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    if (
      !isTracking.current ||
      touchStartX.current === null ||
      touchStartY.current === null
    ) {
      return;
    }

    const touch = event.touches[0];
    const deltaX = touch.clientX - touchStartX.current;
    const deltaY = touch.clientY - touchStartY.current;

    // Если движение больше по вертикали, прекращаем отслеживание,
    // чтобы не мешать обычному вертикальному скроллу.
    if (Math.abs(deltaY) > Math.abs(deltaX)) {
      isTracking.current = false;
    }
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    if (!isTracking.current || touchStartX.current === null) {
      return;
    }

    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - touchStartX.current;

    // Свайп вправо по открытому правому сайдбару закрывает его
    if (deltaX >= SWIPE_THRESHOLD && props.onClose) {
      props.onClose();
    }

    isTracking.current = false;
    touchStartX.current = null;
    touchStartY.current = null;
  };

  return (
    <div
      className="overflow-hidden shadow-y-first shadow-lg z-1 rounded-xl transition-all duration-300"
      style={{ width: props.isOpen ? sidebarWidth : 0 }}
    >
      <div
        className="bg-b-first border-r border-y-hover/80 rounded-xl h-full overflow-y-auto"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <FilterSection title="Цена">
          <input
            type="range"
            className="w-full accent-y-hover"
          />
        </FilterSection>

        <FilterSection title="Лицензия">
          {["РМРС", "Без лицензии"].map((item) => (
            <label key={item} className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" className="accent-y-hover" />
              <span className="text-b-first">{item}</span>
            </label>
          ))}
        </FilterSection>
      </div>
    </div>
  );
};

export default FiltersSidebar;