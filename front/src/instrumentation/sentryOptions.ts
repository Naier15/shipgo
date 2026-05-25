import type { BrowserOptions, NodeOptions } from "@sentry/nextjs";
import { appRelease } from "@/lib/appRelease";
import { formatSentryEvent } from "@/lib/sentryReport";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN?.trim() || undefined;

const shared = {
  dsn,
  enabled: process.env.SENTRY_ENABLED === "true" && Boolean(dsn),
  release: appRelease,
  environment:
    process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT
    ?? process.env.NODE_ENV
    ?? "development",
  attachStacktrace: true,
  beforeSend: formatSentryEvent,
  ignoreErrors: [
    "ResizeObserver loop limit exceeded",
    "ResizeObserver loop completed with undelivered notifications",
    /^Non-Error promise rejection captured/i,
  ],
  denyUrls: [/extensions\//i, /^chrome:\/\//i, /^chrome-extension:\/\//i],
};

export const serverSentryOptions: NodeOptions = shared;

export const clientSentryOptions: BrowserOptions = {
  ...shared,
  // Ошибки клиента идут через error boundary; иначе Sentry получает дубликаты.
  integrations: (integrations) =>
    integrations.filter(({ name }) => name !== "GlobalHandlers"),
};
