"use client";

import { useQuery } from "@tanstack/react-query";
import { apiUrl } from "@/lib/api";

export type CategoryOption = {
  id: number;
  title: string;
};

export function useCategories() {
  return useQuery<CategoryOption[]>({
    queryKey: ["categories"],
    queryFn: async () => {
      const response = await fetch(apiUrl("/v1/categories"));
      if (!response.ok) {
        throw new Error("Ошибка загрузки");
      }
      return (await response.json()) as CategoryOption[];
    },
    staleTime: Infinity,
    gcTime: 1 * 24 * 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
