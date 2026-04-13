"use client";

import { useEffect, useRef, useState } from "react";
import CategoriesSection from "./CategoriesSection";
import { useQuery } from "@tanstack/react-query";
import { apiUrl } from "@/lib/api";
import { Button } from "@/ui/button";
import { CATEGORY_ICON_BY_ID, DEFAULT_CATEGORY_ICON } from "@/lib/categoryIcons";

export type Category = {
  id: number;
  title: string;
}

const CategoriesSidebar = (
  props: {
    isOpen: boolean;
    isMobile: boolean;
    onClose: () => void;
    appliedCategoryIds?: number[] | null;
    onApply?: (categoryIds: number[]) => void;
  }
) => {
  const sidebarWidth = props.isMobile ? "80vw" : 280;
  const SWIPE_THRESHOLD = 50;
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const isTracking = useRef(false);
  const [ categories, setCategories ] = useState<Category[]>([]);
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

    // Свайп влево по открытому левому сайдбару закрывает его
    if (deltaX <= -SWIPE_THRESHOLD && props.onClose) {
      props.onClose();
    }

    isTracking.current = false;
    touchStartX.current = null;
    touchStartY.current = null;
  };

  const { data, isLoading, error } = useQuery<Category[]>({
    queryKey: ["categories"],
    queryFn: async () => {
      const res = await fetch(apiUrl("/v1/categories"));
      if (!res.ok) {
        throw new Error("Ошибка загрузки");
      }
      return res.json();
    },
  });

  useEffect(() => {
    if (!data) 
      return;

    setCategories(data);
    const availableIds = data.map((category) => category.id);
    const appliedCategoryIds = props.appliedCategoryIds ?? null;

    setSelectedCategoryIds((previousIds) => {
      if (appliedCategoryIds !== null) {
        return appliedCategoryIds.filter((id) => availableIds.includes(id));
      }
      if (previousIds.length === 0) {
        return availableIds;
      }
      return previousIds.filter((id) => availableIds.includes(id));
    });
  }, [data, props.appliedCategoryIds]);

  const toggleCategory = (categoryId: number) => {
    setSelectedCategoryIds((previousIds) => {
      if (previousIds.includes(categoryId)) {
        return previousIds.filter((id) => id !== categoryId);
      }
      return [...previousIds, categoryId];
    });
  };

  const toggleAllCategories = () => {
    const allCategoryIds = categories.map((category) => category.id);

    setSelectedCategoryIds((previousIds) => {
      if (previousIds.length === 0) {
        return allCategoryIds;
      }
      return [];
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
        <CategoriesSection>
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
              className="flex-1 cursor-pointer bg-y-first text-b-first hover:bg-y-hover"
              onClick={() => props.onApply?.(selectedCategoryIds)}
            >
              Применить
            </Button>
            <Button
              type="button"
              variant="outline"
              className="flex-1 cursor-pointer border-y-hover text-y-first hover:bg-y-first hover:text-b-first"
              onClick={toggleAllCategories}
            >
              Сбросить
            </Button>
          </div>
        </CategoriesSection>
      </div>
    </div>
  );
};

export default CategoriesSidebar;

