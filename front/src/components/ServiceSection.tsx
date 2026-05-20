"use client";

import { Loader2, PanelLeftClose } from "lucide-react";
import { Button } from "@/ui/button";
import { Fragment, useCallback, useEffect, useRef, useState, type RefObject } from "react";
import ServiceModal from "@/components/ServiceModal";
import ServiceCard from "@/components/ServiceCard";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { apiJson } from "@/lib/apiClient";
import { Document } from "@/dto/document";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { cn } from "@/lib/utils";

export type Supplier = {
  id: number;
  user_id?: number | null;
  title: string;
  inn: string | number;
  kpp?: string | null;
  orgn?: string | null;
  bank_name?: string | null;
  bank_account?: string | null;
  bik?: string | null;
  corr_account?: string | null;
  address?: string | null;
  phone: string;
  director?: string | null;
  comment?: string | null;
  visibles?: string[] | null;
};

export type Category = {
  id: number;
  title: string;
};

export type Service = {
  id: number;
  title: string;
  description: string;
  supplier: Supplier;
  category: Category;
  documents: Document[];
};

const ServiceSection = (
  props: {
    scrollRef: RefObject<HTMLDivElement | null>;
    searchQuery: string;
    appliedCategoryIds: number[] | null;
    isCategoriesOpen: boolean;
    onCategoriesClick: () => void;
    isFiltersOpen: boolean;
    onFiltersClick: () => void;
    isMobile: boolean;
  }
) => {
  const [cards, setCards] = useState<Service[]>([]);
  const [selectedFeature, setSelectedFeature] = useState<Service>();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const queryClient = useQueryClient();

  const handleCardClick = (feature: Service) => {
    setSelectedFeature(feature);
    setIsModalOpen(true);
  };

  const PAGE_SIZE = 10;
  const normalizedSearchQuery = props.searchQuery.trim();
  const selectedCategoryKey = props.appliedCategoryIds === null
    ? "all"
    : props.appliedCategoryIds.join(",");

  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage, refetch } = useInfiniteQuery<Service[]>({
    queryKey: ["services", normalizedSearchQuery, selectedCategoryKey],
    queryFn: async ({ pageParam }) => {
      if (props.appliedCategoryIds !== null && props.appliedCategoryIds.length === 0) {
        return [];
      }

      const skip = pageParam as number;
      const params = new URLSearchParams({
        skip: String(skip),
        limit: String(PAGE_SIZE),
      });

      if (normalizedSearchQuery.length > 0) {
        params.set("q", normalizedSearchQuery);
      }

      if (props.appliedCategoryIds !== null) {
        for (const categoryId of props.appliedCategoryIds) {
          params.append("category_ids", String(categoryId));
        }
      }

      const endpoint = normalizedSearchQuery.length > 0
        ? `/v1/services/search?${params.toString()}`
        : `/v1/services?${params.toString()}`;
      return apiJson<Service[]>(endpoint);
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.length < PAGE_SIZE) return undefined;
      return allPages.length * PAGE_SIZE;
    },
  });

  useEffect(() => {
    if (!data) return;
    setCards(data.pages.flat());
  }, [data]);

  const handlePullRefresh = useCallback(async () => {
    await queryClient.resetQueries({
      queryKey: ["services", normalizedSearchQuery, selectedCategoryKey],
    });
    await refetch();
  }, [queryClient, normalizedSearchQuery, selectedCategoryKey, refetch]);

  const {
    pullDistance,
    showIcon,
    iconSizePx,
    isRefreshing,
    refreshThreshold,
  } = usePullToRefresh(props.scrollRef, {
    onRefresh: handlePullRefresh,
    enabled: !isModalOpen,
  });

  useEffect(() => {
    const node = loadMoreRef.current;
    const root = props.scrollRef.current;
    if (!node || !hasNextPage || !root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const firstEntry = entries[0];
        if (firstEntry?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { root, rootMargin: "200px", threshold: 0.1 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, props.scrollRef, cards.length]);

  return (
    <section className="flex h-full min-h-0 flex-1 flex-col overflow-hidden rounded-t-xl border-t border-y-hover/80 bg-b-second">
      <div
        ref={props.scrollRef}
        className={cn(
          "relative min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch]",
          (props.isCategoriesOpen || props.isFiltersOpen) && "overflow-x-hidden",
        )}
      >
        <div
          className="pointer-events-none flex items-end justify-center overflow-hidden transition-[height] duration-200 ease-out"
          style={{ height: pullDistance > 0 || isRefreshing ? pullDistance : 0 }}
          aria-hidden={!showIcon}
        >
          {showIcon ? (
            <Loader2
              className={cn(
                "mb-2 shrink-0 text-y-first transition-transform duration-150",
                isRefreshing && "animate-spin",
              )}
              style={{ width: iconSizePx, height: iconSizePx }}
              aria-label={isRefreshing ? "Обновление" : "Потяните для обновления"}
            />
          ) : null}
        </div>
        {!isRefreshing && pullDistance >= refreshThreshold * 0.85 && pullDistance > 0 ? (
          <p className="pointer-events-none -mt-1 mb-2 text-center text-xs text-y-first/80">
            Отпустите для обновления
          </p>
        ) : null}

        <div className="pointer-events-none sticky top-0 z-40 flex shrink-0 justify-between">
          <div className="pointer-events-auto">
            {props.isCategoriesOpen ? (
              <div className="m-5 flex h-8 w-8 rounded-full hover:shadow-[0_0_40px_#FFD400]/40 transition-shadow duration-100">
                <PanelLeftClose
                  strokeWidth="2px"
                  onClick={props.onCategoriesClick}
                  className="m-auto h-full w-full cursor-pointer text-y-first hover:text-y-hover"
                />
              </div>
            ) : (
              (!props.isMobile || !props.isFiltersOpen) && (
                <Button
                  size="sm"
                  onClick={props.onCategoriesClick}
                  className="relative m-1.5 cursor-pointer rounded-br-3xl border border-y-hover bg-b-second px-3 text-y-first hover:bg-y-first hover:text-b-first"
                >
                  Категории
                </Button>
              )
            )}
          </div>
        </div>

        {isLoading && !isRefreshing && (
          <div className="py-8 text-center">Загружаем услуги...</div>
        )}
        {error && (
          <div className="py-8 text-center">Произошла ошибка. Попробуйте позже</div>
        )}
        {!isLoading && !error && cards.length === 0 && (
          <div className="py-8 text-center">По вашему запросу ничего не найдено</div>
        )}
        {!isLoading && !error && cards.length > 0 && (
          <div className="container mx-auto px-10 lg:px-30">
            <div className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-3">
              {cards.map((card, index) => (
                <Fragment key={card.id}>
                  {index > 0 ? (
                    <div
                      className="col-span-1 h-px w-full shrink-0 rounded-full bg-y-first shadow-[0_0_10px_#FFD400,0_0_15px_#FFEA70,0_0_28px_rgba(255,212,0,0.35)] xl:hidden"
                      role="separator"
                      aria-hidden
                    />
                  ) : null}
                  <ServiceCard
                    service={card}
                    index={index}
                    onClick={() => handleCardClick(card)}
                  />
                </Fragment>
              ))}
            </div>
            <div ref={loadMoreRef} className="h-10" />
            {isFetchingNextPage && <div className="py-4 text-center">Loading...</div>}
          </div>
        )}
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
