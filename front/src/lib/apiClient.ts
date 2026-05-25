"use client";

import { apiUrl } from "@/lib/api";
import { isAccessTokenValid } from "@/lib/jwtPayload";
import { reportApiError } from "@/lib/sentryReport";

const DEFAULT_TIMEOUT_MS = 15000;
const CSRF_COOKIE_NAME = "csrf_token";
const CSRF_HEADER_NAME = "X-CSRF-Token";

let cachedCsrfToken: string | null = null;
let refreshInFlight: Promise<string | null> | null = null;

export function setCsrfTokenCache(token: string | null | undefined): void {
  cachedCsrfToken = token?.trim() ? token : null;
}

export function clearCsrfTokenCache(): void {
  cachedCsrfToken = null;
}

type JsonBody = Record<string, unknown> | Array<unknown>;

type ApiRequestOptions = Omit<RequestInit, "body"> & {
  body?: BodyInit | JsonBody;
  accessToken?: string | null;
  timeoutMs?: number;
  retryOnAuthError?: boolean;
};

export class ApiError extends Error {
  status: number;
  detail: string;
  payload: unknown;

  constructor(message: string, status: number, detail: string, payload: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
    this.payload = payload;
  }
}

function isJsonBody(value: unknown): value is JsonBody {
  if (!value || typeof value !== "object") return false;
  if (value instanceof FormData || value instanceof Blob || value instanceof URLSearchParams) return false;
  if (typeof ArrayBuffer !== "undefined" && value instanceof ArrayBuffer) return false;
  return true;
}

async function parseErrorPayload(response: Response): Promise<{ detail: string; payload: unknown }> {
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const payload = (await response.json()) as { detail?: string } | unknown;
    const detail = (
      typeof payload === "object"
      && payload !== null
      && "detail" in payload
      && typeof (payload as { detail?: unknown }).detail === "string"
    )
      ? (payload as { detail: string }).detail
      : response.statusText || "Request failed";
    return { detail, payload };
  }

  const text = await response.text();
  return { detail: text || response.statusText || "Request failed", payload: text };
}

export function toApiError(error: unknown, fallbackMessage = "Ошибка сети"): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof Error && error.name === "AbortError") {
    return new ApiError("Превышено время ожидания запроса", 0, "timeout", null);
  }
  const message = error instanceof Error && error.message ? error.message : fallbackMessage;
  return new ApiError(message, 0, message, null);
}

function getStoredAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("access_token");
}

function storeAccessToken(token: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("access_token", token);
}

function getCookieValue(name: string): string | null {
  if (typeof document === "undefined") return null;
  const cookies = document.cookie ? document.cookie.split("; ") : [];
  const prefix = `${name}=`;
  for (const cookie of cookies) {
    if (cookie.startsWith(prefix)) {
      return decodeURIComponent(cookie.slice(prefix.length));
    }
  }
  return null;
}

function shouldAttachCsrf(path: string, method: string): boolean {
  const upperMethod = method.toUpperCase();
  if (upperMethod === "GET" || upperMethod === "HEAD" || upperMethod === "OPTIONS") {
    return false;
  }
  return path.startsWith("/v1/auth/");
}

async function ensureCsrfToken(timeoutMs: number): Promise<string | null> {
  const fromCookie = getCookieValue(CSRF_COOKIE_NAME);
  if (fromCookie) {
    cachedCsrfToken = fromCookie;
    return fromCookie;
  }
  if (cachedCsrfToken) {
    return cachedCsrfToken;
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(apiUrl("/v1/auth/csrf"), {
      method: "GET",
      credentials: "include",
      signal: controller.signal,
    });
    if (!response.ok) return null;

    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const payload = (await response.json()) as { csrf_token?: string };
      if (payload.csrf_token) {
        cachedCsrfToken = payload.csrf_token;
        return payload.csrf_token;
      }
    }

    const afterCookie = getCookieValue(CSRF_COOKIE_NAME);
    if (afterCookie) {
      cachedCsrfToken = afterCookie;
    }
    return afterCookie ?? cachedCsrfToken;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function resolveHeadersAndBody(
  headers: HeadersInit | undefined,
  body: BodyInit | JsonBody | undefined,
  accessToken: string | null | undefined,
): { headers: Headers; body: BodyInit | undefined } {
  const resolvedHeaders = new Headers(headers);
  if (accessToken) {
    resolvedHeaders.set("Authorization", `Bearer ${accessToken}`);
  }

  let resolvedBody: BodyInit | undefined;
  if (isJsonBody(body)) {
    if (!resolvedHeaders.has("Content-Type")) {
      resolvedHeaders.set("Content-Type", "application/json");
    }
    resolvedBody = JSON.stringify(body);
  } else {
    resolvedBody = body;
  }

  return {
    headers: resolvedHeaders,
    body: resolvedBody,
  };
}

async function tryRefreshAccessToken(timeoutMs: number): Promise<string | null> {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const csrfToken = await ensureCsrfToken(timeoutMs);
      if (!csrfToken) return null;

      const headers = new Headers();
      headers.set(CSRF_HEADER_NAME, csrfToken);
      const storedToken = getStoredAccessToken();
      if (storedToken) {
        headers.set("Authorization", `Bearer ${storedToken}`);
      }

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetch(apiUrl("/v1/auth/refresh"), {
          method: "POST",
          credentials: "include",
          headers,
          signal: controller.signal,
        });
        if (response.status === 401 && attempt === 0) {
          await new Promise((resolve) => window.setTimeout(resolve, 150));
          continue;
        }
        if (!response.ok) return null;

        const payload = (await response.json()) as {
          access_token?: string;
          csrf_token?: string;
        };
        if (!payload.access_token) return null;

        storeAccessToken(payload.access_token);
        if (payload.csrf_token) {
          setCsrfTokenCache(payload.csrf_token);
        }
        return payload.access_token;
      } catch {
        return null;
      } finally {
        window.clearTimeout(timeoutId);
      }
    }
    return null;
  })();

  try {
    return await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}

async function resolveAccessToken(
  path: string,
  accessTokenOverride: string | null | undefined,
  timeoutMs: number,
): Promise<{ token: string | null; hadStoredSession: boolean }> {
  if (path === "/v1/auth/refresh") {
    return { token: null, hadStoredSession: Boolean(getStoredAccessToken()) };
  }

  const storedToken = getStoredAccessToken();
  const hadStoredSession = Boolean(storedToken);
  const requestedToken = accessTokenOverride ?? storedToken;
  if (!requestedToken) {
    return { token: null, hadStoredSession: false };
  }

  if (isAccessTokenValid(requestedToken)) {
    return { token: requestedToken, hadStoredSession };
  }

  const refreshedToken = await tryRefreshAccessToken(timeoutMs);
  return { token: refreshedToken, hadStoredSession };
}

export async function apiRequest(path: string, options: ApiRequestOptions = {}): Promise<Response> {
  const {
    accessToken: accessTokenOverride,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    headers,
    body,
    retryOnAuthError = true,
    credentials = "include",
    ...init
  } = options;

  const { token: accessToken, hadStoredSession } = await resolveAccessToken(
    path,
    accessTokenOverride,
    timeoutMs,
  );
  const hasAuthContext = hadStoredSession || Boolean(accessTokenOverride);
  const { headers: resolvedHeaders, body: resolvedBody } = resolveHeadersAndBody(
    headers,
    body,
    accessToken,
  );
  const method = (init.method ?? "GET").toUpperCase();
  if (shouldAttachCsrf(path, method)) {
    const csrfToken = await ensureCsrfToken(timeoutMs);
    if (!csrfToken) {
      throw new ApiError("CSRF token missing", 403, "CSRF token is required", null);
    }
    resolvedHeaders.set(CSRF_HEADER_NAME, csrfToken);
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(apiUrl(path), {
      ...init,
      credentials,
      headers: resolvedHeaders,
      body: resolvedBody,
      signal: controller.signal,
    });

    if (
      response.status === 401
      && retryOnAuthError
      && hasAuthContext
      && path !== "/v1/auth/refresh"
    ) {
      const refreshedAccessToken = await tryRefreshAccessToken(timeoutMs);
      if (refreshedAccessToken) {
        const retried = resolveHeadersAndBody(headers, body, refreshedAccessToken);
        if (shouldAttachCsrf(path, method)) {
          const csrfToken = await ensureCsrfToken(timeoutMs);
          if (!csrfToken) {
            throw new ApiError("CSRF token missing", 403, "CSRF token is required", null);
          }
          retried.headers.set(CSRF_HEADER_NAME, csrfToken);
        }
        const retriedResponse = await fetch(apiUrl(path), {
          ...init,
          credentials,
          headers: retried.headers,
          body: retried.body,
          signal: controller.signal,
        });

        if (!retriedResponse.ok) {
          const { detail, payload } = await parseErrorPayload(retriedResponse);
          const apiError = new ApiError(detail, retriedResponse.status, detail, payload);
          reportApiError(apiError, {
            method,
            path,
          });
          throw apiError;
        }
        return retriedResponse;
      }
    }

    if (!response.ok) {
      const { detail, payload } = await parseErrorPayload(response);
      const apiError = new ApiError(detail, response.status, detail, payload);
      reportApiError(apiError, {
        method,
        path,
      });
      throw apiError;
    }

    return response;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function apiJson<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const response = await apiRequest(path, options);
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}
