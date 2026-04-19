import { apiUrl } from "@/lib/api";

type JwtPayload = {
  exp?: number;
  sub?: string | number;
};

/** Декодирует payload JWT (без проверки подписи — только для чтения exp). */
export function decodeJwtPayload(token: string): JwtPayload | null {
  const parts = token.split(".");
  if (parts.length < 2) return null;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const normalized = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    return JSON.parse(atob(normalized)) as JwtPayload;
  } catch {
    return null;
  }
}

/** Секунды запаса до истечения, чтобы не считать токен валидным в последнюю миллисекунду. */
const EXPIRY_SKEW_SEC = 30;

export function isAccessTokenValid(token: string | null): boolean {
  if (!token) return false;
  const payload = decodeJwtPayload(token);
  if (payload?.exp == null) return false;
  const expMs = payload.exp * 1000;
  return Date.now() < expMs - EXPIRY_SKEW_SEC * 1000;
}

type SessionResponse = {
  access_token: string;
  refresh_token: string;
  expired_at: number;
  token_type?: string;
};

export async function refreshTokens(): Promise<boolean> {
  try {
    const response = await fetch(apiUrl("/v1/auth/refresh"), {
      method: "POST",
      credentials: "include",
    });
    if (!response.ok) return false;
    const data = (await response.json()) as SessionResponse;
    if (!data.access_token || !data.refresh_token) return false;
    localStorage.setItem("access_token", data.access_token);
    return true;
  } catch {
    return false;
  }
}

/** Выход: отзыв сессии на сервере (Bearer access + cookie refresh), очистка localStorage. */
export async function logoutSession(): Promise<void> {
  const access = localStorage.getItem("access_token");
  try {
    if (access) {
      await fetch(apiUrl("/v1/auth/logout"), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${access}`,
        },
        credentials: "include",
      });
    }
  } finally {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
  }
}
