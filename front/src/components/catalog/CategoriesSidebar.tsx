"use client";

import { useEffect, useRef, useState } from "react";
import { useCategories, type CategoryOption } from "@/hooks/useCategories";
import { Button } from "@/ui/button";
import { CATEGORY_ICON_BY_ID, DEFAULT_CATEGORY_ICON } from "@/lib/categoryIcons";
import { cn } from "@/lib/utils";

export type Category = CategoryOption;

const CategoriesSidebar = (
  props: {
    isOpen: boolean;
    isMobile: boolean;
    onClose: () => void;
    appliedCategoryIds?: number[] | null;
    onApply?: (categoryIds: number[] | null) => void;
  }
) => {
  const sidebarWidth = props.isMobile ? "80vw" : 280;
  const SWIPE_THRESHOLD = 50;
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const isTracking = useRef(false);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);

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

    if (deltaX <= -SWIPE_THRESHOLD && props.onClose) {
      props.onClose();
    }

    isTracking.current = false;
    touchStartX.current = null;
    touchStartY.current = null;
  };

  const { data } = useCategories();
  const categories: Category[] = data ?? [];

  useEffect(() => {
    if (!categories.length) {
      return;
    }

    const availableIds = new Set(categories.map((category) => category.id));
    const appliedCategoryIds = props.appliedCategoryIds ?? null;

    setSelectedCategoryIds(() => {
      if (appliedCategoryIds !== null) {
        return appliedCategoryIds.filter((id) => availableIds.has(id));
      }
      return [];
    });
  }, [data, props.appliedCategoryIds]);

  const handleApply = () => {
    const allCategoryIds = categories.map((category) => category.id);
    if (
      selectedCategoryIds.length === 0
      || selectedCategoryIds.length === allCategoryIds.length
    ) {
      props.onApply?.(null);
    } else {
      props.onApply?.(selectedCategoryIds);
    }

    if (props.isMobile) {
      props.onClose();
    }
  };

  const handleReset = () => {
    setSelectedCategoryIds([]);
    if (!props.isMobile) {
      props.onApply?.(null);
    }
  };

  const mobileActionButtonClass = props.isMobile
    ? "touch-manipulation active:bg-y-hover active:border-y-first"
    : "hover:bg-y-hover";

  const toggleCategory = (categoryId: number) => {
    setSelectedCategoryIds((previousIds) => {
      if (previousIds.includes(categoryId)) {
        return previousIds.filter((id) => id !== categoryId);
      }
      return [...previousIds, categoryId];
    });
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
        <div className="rounded-lg bg-w-first overflow-hidden m-2">
          <div className="flex justify-between items-center px-4 py-3 bg-b-second">
            <span className="font-medium m-auto text-y-first">Категории</span>
          </div>
          <div className="p-4 space-y-3 text-sm">
            {categories.map((category) => {
              const CategoryIcon = CATEGORY_ICON_BY_ID[category.id] ?? DEFAULT_CATEGORY_ICON;

              return (
                <label key={category.id} className="flex items-center gap-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedCategoryIds.includes(category.id)}
                    onChange={() => toggleCategory(category.id)}
                    className="scale-130 hover:scale-150 accent-y-hover"
                  />
                  <span className="text-b-first">{category.title}</span>
                  <CategoryIcon className="ml-auto h-4 w-4 text-b-second/60" />
                </label>
              );
            })}
            <div className="mt-4 flex items-center gap-2">
              <Button
                type="button"
                className={cn(
                  "flex-1 cursor-pointer text-b-first border border-b-first",
                  mobileActionButtonClass,
                )}
                onClick={handleApply}
              >
                Применить
              </Button>
              <Button
                type="button"
                className={cn(
                  "flex-1 cursor-pointer text-b-first border border-b-first",
                  mobileActionButtonClass,
                )}
                onClick={handleReset}
              >
                Сбросить
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CategoriesSidebar;
