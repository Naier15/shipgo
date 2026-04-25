"use client";

import { apiUrl } from "@/lib/api";

const DEFAULT_TIMEOUT_MS = 15000;

type JsonBody = Record<string, unknown> | Array<unknown>;

type ApiRequestOptions = Omit<RequestInit, "body"> & {
  body?: BodyInit | JsonBody;
  accessToken?: string | null;
  timeoutMs?: number;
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

export async function apiRequest(path: string, options: ApiRequestOptions = {}): Promise<Response> {
  const {
    accessToken,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    headers,
    body,
    credentials = "include",
    ...init
  } = options;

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

    if (!response.ok) {
      const { detail, payload } = await parseErrorPayload(response);
      throw new ApiError(detail, response.status, detail, payload);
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
