"use client";

import * as Sentry from "@sentry/nextjs";
import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.withScope((scope) => {
      scope.setTag("error_boundary", "global");
      const tags = (error as Error & { sentryTags?: Record<string, string> }).sentryTags;
      if (tags) {
        for (const [key, value] of Object.entries(tags)) {
          scope.setTag(key, value);
        }
      }
      if (error.digest) {
        scope.setExtra("next_digest", error.digest);
      }
      Sentry.captureException(error);
    });
  }, [error]);

  return (
    <html lang="ru">
      <body className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-b-first px-6 text-center text-w-first">
        <h1 className="text-2xl font-semibold">Что-то пошло не так</h1>
        <p className="max-w-md text-sm text-w-second">
          Ошибка уже отправлена в мониторинг. Попробуйте обновить страницу или вернуться на главную.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-lg bg-y-first px-4 py-2 text-sm font-semibold text-b-first transition-colors hover:bg-y-hover"
          >
            Попробовать снова
          </button>
          <Link
            href="/"
            className="rounded-lg border border-y-hover/40 px-4 py-2 text-sm font-medium text-y-first transition-colors hover:border-y-hover hover:text-y-hover"
          >
            На главную
          </Link>
        </div>
      </body>
    </html>
  );
}
