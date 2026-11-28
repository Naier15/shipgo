"use client";

import { PanelLeftClose, PanelRightClose } from "lucide-react";
import { Button } from "@/ui/button";
import { Fragment, useCallback, useEffect, useRef, useState, type RefObject } from "react";
import ServiceModal from "@/components/catalog/ServiceModal";
import ServiceCard from "@/components/catalog/ServiceCard";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { apiJson } from "@/lib/apiClient";
import { Document } from "@/dto/document";
import type { Service } from "@/dto/document";
import { PullToRefresh } from "@/components/header/PullToRefresh";
import { cn } from "@/lib/utils";
import { createWelcomeService, isDefaultCatalogView, isWelcomeService } from "@/lib/welcomeService";

export type { Service, Supplier, Category } from "@/dto/document";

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
  const showWelcomeCard = isDefaultCatalogView(normalizedSearchQuery, props.appliedCategoryIds);
  const selectedCategoryKey = props.appliedCategoryIds === null
    ? "all"
    : props.appliedCategoryIds.join(",");

  const { data, isPending, error, fetchNextPage, hasNextPage, isFetchingNextPage, refetch } = useInfiniteQuery<Service[]>({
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

  const cards = data?.pages.flat() ?? [];
  const displayCards = showWelcomeCard
    ? [createWelcomeService(), ...cards]
    : cards;

  const handlePullRefresh = useCallback(async () => {
    await queryClient.resetQueries({
      queryKey: ["services", normalizedSearchQuery, selectedCategoryKey],
    });
    await refetch();
  }, [queryClient, normalizedSearchQuery, selectedCategoryKey, refetch]);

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
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, props.scrollRef, displayCards.length]);

  return (
    <section className="flex h-full min-h-0 flex-1 flex-col overflow-hidden rounded-t-xl border-t border-y-hover/80 bg-b-second">
      <PullToRefresh
        scrollRef={props.scrollRef}
        onRefresh={handlePullRefresh}
        enabled={!isModalOpen}
        className={cn(
          "min-h-0 flex-1",
          (props.isCategoriesOpen || props.isFiltersOpen) && "overflow-x-hidden",
        )}
      >
        {({ isRefreshing }) => (
        <>
        <div className="pointer-events-none sticky top-0 z-40 h-0 overflow-visible">
          <div
            className={cn(
              "pointer-events-auto absolute top-0 left-0",
              props.isCategoriesOpen ? "top-5 left-5" : "top-1.5 left-1.5",
            )}
          >
            {props.isCategoriesOpen ? (
              <div className="flex h-8 w-8 rounded-full hover:shadow-[0_0_40px_#FFD400]/40 transition-shadow duration-100">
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
                  className="relative cursor-pointer rounded-br-3xl border border-y-hover bg-b-second px-3 text-y-first hover:bg-y-first hover:text-b-first"
                >
                  Категории
                </Button>
              )
            )}
          </div>
          <div
            className={cn(
              "pointer-events-auto absolute top-0 right-0",
              props.isFiltersOpen ? "top-5 right-5" : "top-1.5 right-1.5",
            )}
          >
            {props.isFiltersOpen ? (
              <div className="flex h-8 w-8 rounded-full hover:shadow-[0_0_40px_#FFD400]/40 transition-shadow duration-100">
                <PanelRightClose
                  strokeWidth="2px"
                  onClick={props.onFiltersClick}
                  className="m-auto h-full w-full cursor-pointer text-y-first hover:text-y-hover"
                />
              </div>
            ) : (
              (!props.isMobile || !props.isCategoriesOpen) && (
                <Button
                  size="sm"
                  onClick={props.onFiltersClick}
                  className="relative cursor-pointer rounded-bl-3xl border border-y-hover bg-b-second px-3 text-y-first hover:bg-y-first hover:text-b-first"
                >
                  Фильтры
                </Button>
              )
            )}
          </div>
        </div>

        {isPending && !isRefreshing && (
          <div className="py-8 text-center">Загружаем услуги...</div>
        )}
        {!isPending && error && (
          <div className="py-8 text-center">Произошла ошибка. Попробуйте позже</div>
        )}
        {!isPending && !error && displayCards.length === 0 && (
          <div className="py-8 text-center">По вашему запросу ничего не найдено</div>
        )}
        {!isPending && !error && displayCards.length > 0 && (
          <div className="container mx-auto px-10 lg:px-30">
            <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3 xl:items-stretch pt-10">
              {displayCards.map((card, index) => {
                const isWelcomeCard = isWelcomeService(card.id);

                return (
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
                      variant={isWelcomeCard ? "welcome" : "default"}
                      className={isWelcomeCard ? "xl:col-span-3" : undefined}
                      onClick={() => handleCardClick(card)}
                    />
                  </Fragment>
                );
              })}
            </div>
            <div ref={loadMoreRef} className="h-10" />
            {isFetchingNextPage && <div className="py-4 text-center">Loading...</div>}
          </div>
        )}
        </>
        )}
      </PullToRefresh>

      <ServiceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        service={selectedFeature}
      />
    </section>
  );
};

export default ServiceSection;
