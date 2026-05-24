const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

export const isSentryEnabled = Boolean(dsn);

export function getBaseSentryOptions() {
  const isProduction = process.env.NODE_ENV === "production";

  return {
    dsn,
    enabled: isSentryEnabled,
    environment:
      process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ??
      process.env.NODE_ENV ??
      "development",
    tracesSampleRate: isProduction ? 0.1 : 1.0,
    sendDefaultPii: false,
  };
}
