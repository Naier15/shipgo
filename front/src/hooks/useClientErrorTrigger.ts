"use client";

import { useCallback, useState } from "react";

/** Пробрасывает ошибку в render, чтобы сработал route error boundary. */
export function useClientErrorTrigger() {
  const [, relay] = useState(0);

  return useCallback((error: Error) => {
    relay(() => {
      throw error;
    });
  }, []);
}
