"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiJson } from "@/lib/apiClient";
import { handleAuthApiError } from "@/lib/authErrors";
import { queryKeys } from "@/lib/queryKeys";
import { useAuthSession } from "@/hooks/useAuthSession";
import type { Service, UserProfile } from "@/dto/document";

export function useProfilePageData() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { userId, isAdmin, isAuthenticated, isLoading: isAuthLoading } = useAuthSession({
    requireAuth: true,
  });

  const profileQuery = useQuery({
    queryKey: userId !== null ? queryKeys.userProfile(userId) : ["user-profile", "guest"],
    queryFn: async () => {
      try {
        return await apiJson<UserProfile>(`/v1/users/${userId}`, { method: "GET" });
      } catch (error) {
        handleAuthApiError(error, router);
      }
    },
    enabled: userId !== null,
    retry: 1,
  });

  const servicesQuery = useQuery({
    queryKey:
      userId !== null
        ? [...queryKeys.servicesMine(userId), isAdmin ? "admin" : "user"]
        : ["services", "mine", "guest"],
    queryFn: async () => {
      try {
        if (isAdmin) {
          return await apiJson<Service[]>("/v1/services/mine", { method: "GET" });
        }
        const supplier = await apiJson<{ id: number }>("/v1/suppliers/me", { method: "GET" });
        return await apiJson<Service[]>(`/v1/services?supplier_id=${supplier.id}`);
      } catch (error) {
        handleAuthApiError(error, router);
      }
    },
    enabled: userId !== null,
    retry: 1,
  });

  const handlePullRefresh = useCallback(async () => {
    if (userId === null) return;
    await queryClient.resetQueries({ queryKey: queryKeys.userProfile(userId) });
    await queryClient.resetQueries({ queryKey: queryKeys.servicesMine(userId) });
    await Promise.all([profileQuery.refetch(), servicesQuery.refetch()]);
  }, [profileQuery, queryClient, servicesQuery, userId]);

  return {
    userId,
    isAuthenticated,
    profile: profileQuery.data,
    services: servicesQuery.data ?? [],
    // Auth starts as "loading" on SSR and first client paint; keep showing the loader
    // until the services query has actually resolved for an authenticated user.
    isServicesLoading: isAuthLoading || (userId !== null && servicesQuery.isPending),
    handlePullRefresh,
  };
}
