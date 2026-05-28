"use client";

import { ReactNode, useEffect, useState } from "react";

const IGNORED_MESSAGES = [
  "ResizeObserver loop limit exceeded",
  "ResizeObserver loop completed with undelivered notifications",
];

function toError(reason: unknown, fallbackMessage: string): Error {
  if (reason instanceof Error) return reason;
  return new Error(typeof reason === "string" ? reason : fallbackMessage);
}

function shouldIgnore(error: Error): boolean {
  return IGNORED_MESSAGES.some((msg) => error.message.includes(msg));
}

/** Перехватывает необработанные ошибки окна и пробрасывает их в error boundary. */
export default function ClientErrorRelay({ children }: { children: ReactNode }) {
  const [relayError, setRelayError] = useState<Error | null>(null);

  useEffect(() => {
    const relay = (error: Error) => {
      if (shouldIgnore(error)) return;
      setRelayError(error);
    };

    const onError = (event: ErrorEvent) => {
      event.preventDefault();
      relay(toError(event.error, event.message || "Client error"));
    };

    const onRejection = (event: PromiseRejectionEvent) => {
      event.preventDefault();
      relay(toError(event.reason, "Unhandled promise rejection"));
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);

    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  if (relayError) {
    throw relayError;
  }

  return children;
}
