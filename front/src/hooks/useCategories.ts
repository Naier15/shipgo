"use client";

import { useQuery } from "@tanstack/react-query";
import { apiJson } from "@/lib/apiClient";

export type CategoryOption = {
  id: number;
  title: string;
};

export function useCategories() {
  return useQuery<CategoryOption[]>({
    queryKey: ["categories"],
    queryFn: () => apiJson<CategoryOption[]>("/v1/categories"),
    staleTime: Infinity,
    gcTime: 1 * 24 * 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
