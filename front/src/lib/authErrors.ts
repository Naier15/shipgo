import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { toApiError } from "@/lib/apiClient";

export function handleAuthApiError(error: unknown, router: AppRouterInstance): never {
  const apiError = toApiError(error);
  if (apiError.status === 401 || apiError.status === 403) {
    localStorage.removeItem("access_token");
    router.replace("/sign-in");
  }
  throw error;
}
