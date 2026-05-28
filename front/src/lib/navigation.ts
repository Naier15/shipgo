import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";

export function navigateToHomeSearch(router: AppRouterInstance, query: string) {
  const normalized = query.trim();
  if (normalized) {
    router.push(`/?q=${encodeURIComponent(normalized)}`);
    return;
  }
  router.push("/");
}
