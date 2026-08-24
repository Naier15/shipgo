type JwtPayload = {
  exp?: number;
  sub?: string | number;
  type?: string;
  admin?: boolean;
  email?: string;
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
