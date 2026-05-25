import * as Sentry from "@sentry/nextjs";
import type { ErrorEvent, EventHint } from "@sentry/nextjs";
import { decodeJwtPayload } from "@/lib/jwtPayload";

const IGNORED_ERROR_MESSAGES = [
  "ResizeObserver loop limit exceeded",
  "ResizeObserver loop completed with undelivered notifications",
  "Non-Error promise rejection captured",
  "Load failed",
  "Failed to fetch",
];

export function formatSentryEvent(event: ErrorEvent, hint: EventHint): ErrorEvent | null {
  const original = hint.originalException;

  if (original instanceof Error && IGNORED_ERROR_MESSAGES.some((msg) => original.message.includes(msg))) {
    return null;
  }

  if (original && typeof original === "object" && "name" in original && original.name === "ApiError") {
    const apiError = original as {
      name: string;
      message: string;
      status: number;
      detail: string;
      payload: unknown;
    };

    event.tags = {
      ...event.tags,
      error_type: "api",
      http_status: String(apiError.status),
    };

    event.contexts = {
      ...event.contexts,
      api: {
        status: apiError.status,
        detail: apiError.detail,
        payload: apiError.payload,
      },
    };

    event.fingerprint = [
      "api-error",
      String(apiError.status),
      apiError.message,
    ];
  }

  if (event.exception?.values?.[0] && !event.transaction) {
    const message = event.exception.values[0].value ?? "Unknown error";
    event.transaction = message.slice(0, 128);
  }

  return event;
}

export function syncSentryUserFromAccessToken(): void {
  if (typeof window === "undefined") return;

  const token = localStorage.getItem("access_token");
  if (!token) {
    Sentry.setUser(null);
    return;
  }

  const payload = decodeJwtPayload(token);
  const userId = payload?.sub != null ? String(payload.sub) : undefined;

  if (!userId) {
    Sentry.setUser(null);
    return;
  }

  Sentry.setUser({ id: userId });
}

export function setSentryRouteContext(pathname: string): void {
  Sentry.setTag("route", pathname);
  Sentry.setContext("navigation", { pathname });
}

export function reportApiError(
  error: { status: number; detail: string; message: string; payload: unknown },
  request: { method: string; path: string },
): void {
  if (error.status > 0 && error.status < 500) {
    return;
  }

  Sentry.withScope((scope) => {
    scope.setTag("error_type", "api");
    scope.setTag("http_status", String(error.status));
    scope.setTag("http_method", request.method);
    scope.setContext("api_request", {
      method: request.method,
      path: request.path,
      status: error.status,
      detail: error.detail,
    });
    scope.setContext("api_response", {
      payload: error.payload,
    });
    scope.setFingerprint(["api-error", String(error.status), request.path]);

    Sentry.captureException(error);
  });
}

export type ClientErrorWithTags = Error & {
  sentryTags?: Record<string, string>;
};

export function createClientError(
  message: string,
  tags?: Record<string, string>,
): ClientErrorWithTags {
  const error = new Error(message) as ClientErrorWithTags;
  if (tags) {
    error.sentryTags = tags;
  }
  return error;
}
