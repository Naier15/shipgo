import { apiJson, apiRequest, clearCsrfTokenCache, setCsrfTokenCache } from "@/lib/apiClient";

export { decodeJwtPayload, isAccessTokenValid } from "@/lib/jwtPayload";

type SessionResponse = {
  access_token: string;
  expired_at: number;
  token_type?: string;
  csrf_token?: string;
};

export async function refreshTokens(): Promise<boolean> {
  try {
    const data = await apiJson<SessionResponse>("/v1/auth/refresh", {
      method: "POST",
      retryOnAuthError: false,
    });
    if (!data.access_token) return false;
    localStorage.setItem("access_token", data.access_token);
    setCsrfTokenCache(data.csrf_token);
    return true;
  } catch {
    return false;
  }
}

/** Выход: отзыв сессии на сервере (Bearer access + cookie refresh), очистка localStorage. */
export async function logoutSession(): Promise<void> {
  try {
    await apiRequest("/v1/auth/logout", {
      method: "POST",
      retryOnAuthError: false,
    });
  } catch {
    // Client-side logout should succeed even if server session is stale/mismatched.
  } finally {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    clearCsrfTokenCache();
  }
}
