"use client";

import { PanelLeftClose, PanelRightClose } from 'lucide-react';
import { Button } from "@/ui/button";
import { useEffect, useRef, useState } from "react";
import ServiceModal from '@/components/ServiceModal';
import ServiceCard from '@/components/ServiceCard';
import { useInfiniteQuery } from "@tanstack/react-query";
import { apiUrl } from "@/lib/api";
import { Document } from "@/dto/document";

export type Supplier = {
  id: number;
  title: string;
  inn: number;
  phone: string;
}

export type Category = {
  id: number;
  title: string;
}

export type Service = {
  id: number;
  title: string;
  description: string;
  supplier: Supplier;
  category: Category;
  documents: Document[];
}

const ServiceSection = (
  props: {
    isCategoriesOpen: boolean;
    onCategoriesClick: () => void;
    isFiltersOpen: boolean;
    onFiltersClick: () => void;
    isMobile: boolean;
  }
) => {
  // Состояния
  const [cards, setCards] = useState<Service[]>([]);
  const [selectedFeature, setSelectedFeature] = useState<Service>();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const handleCardClick = (feature: Service) => {
    setSelectedFeature(feature);
    setIsModalOpen(true);
  };
  // Состояния

  // Получаем услугу
  const PAGE_SIZE = 10;

  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery<Service[]>({
    queryKey: ["services"],
    queryFn: async ({ pageParam }) => {
      const res = await fetch(apiUrl(`/v1/services?skip=${pageParam as number}`));
      if (!res.ok) {
        throw new Error("Ошибка загрузки");
      }
      return res.json();
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.length < PAGE_SIZE) return undefined;
      return allPages.length * PAGE_SIZE;
    },
  });

  useEffect(() => {
    if (!data) 
      return;

    setCards(data.pages.flat());
  }, [data]);
  // Получаем услугу


  // Дозапрашиваем услугу при достижению конца страницы
  useEffect(() => {
    const node = loadMoreRef.current;
    if (!node || !hasNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const firstEntry = entries[0];
        if (firstEntry?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { root: null, rootMargin: "200px", threshold: 0.1 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);
  // Дозапрашиваем услугу при достижению конца страницы


  if (isLoading) return <div className="text-center">Загружаем услуги...</div>;
  if (error) return <div>Произошла ошибка. Попробуйте позже</div>;
  if (cards.length === 0) return <div>По вашему запросу ничего не найдено</div>;

  return (
    <section className="bg-b-second border-t border-y-hover/80 rounded-xl">
      <div className="sticky top-0 z-40 flex justify-between">
        {
          props.isCategoriesOpen ? (
            <div className="w-8 h-8 m-5 rounded-full hover:shadow-[0_0_40px_#FFD400]/40 transition-shadow duration-100">
              <PanelLeftClose
                strokeWidth="2px"
                onClick={props.onCategoriesClick}
                className="cursor-pointer w-full h-full m-auto text-y-first hover:text-y-hover"
              />
            </div>
          ) : (
            (!props.isMobile || !props.isFiltersOpen) && <Button
              onClick={props.onCategoriesClick}
              className={`cursor-pointer relative m-3 text-y-first border rounded-br-3xl border-y-hover hover:text-b-first hover:bg-y-first`}
            >
              Категории
            </Button>
          )
        }

        {/* {
          props.isFiltersOpen ? (
            <div className="w-10 h-10 m-5 rounded-full hover:shadow-[0_0_40px_#FFD400]/40 transition-shadow duration-100">
              <PanelRightClose
                strokeWidth="2px"
                onClick={props.onFiltersClick}
                className="cursor-pointer w-full h-full m-auto text-y-first hover:text-y-hover"
              />
            </div>
          ) : (
            (!props.isMobile || !props.isCategoriesOpen) && <Button
              onClick={props.onFiltersClick}
              className={`cursor-pointer relative m-3 text-y-first border rounded-bl-3xl border-y-hover hover:text-b-first hover:bg-y-first`}
            >
              Фильтры
            </Button>
          )
        } */}
      </div>

      <div className={`container mx-auto px-25`}>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {cards.map((card, index) => (
            <ServiceCard
              key={index}
              service={card}
              index={index}
              onClick={() => handleCardClick(card)}
            />
          ))}
        </div>
        <div ref={loadMoreRef} className="h-10" />
        {isFetchingNextPage && <div className="py-4 text-center">Loading...</div>}
      </div>

      <ServiceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        service={selectedFeature}
      />
    </section>
  );
};

export default ServiceSection;
