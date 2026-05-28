"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { decodeJwtPayload } from "@/lib/authTokens";

export type AuthSessionStatus = "loading" | "authenticated" | "guest";

export function useAuthSession(options?: { requireAuth?: boolean }) {
  const router = useRouter();
  const requireAuth = options?.requireAuth ?? false;
  const [userId, setUserId] = useState<number | null>(null);
  const [status, setStatus] = useState<AuthSessionStatus>("loading");

  useEffect(() => {
    const accessToken = localStorage.getItem("access_token");
    if (!accessToken) {
      setUserId(null);
      setStatus("guest");
      if (requireAuth) {
        router.replace("/sign-in");
      }
      return;
    }

    const payload = decodeJwtPayload(accessToken);
    const parsedUserId = Number(payload?.sub);
    if (!Number.isInteger(parsedUserId) || parsedUserId <= 0) {
      localStorage.removeItem("access_token");
      setUserId(null);
      setStatus("guest");
      if (requireAuth) {
        router.replace("/sign-in");
      }
      return;
    }

    setUserId(parsedUserId);
    setStatus("authenticated");
  }, [requireAuth, router]);

  return {
    userId,
    status,
    isAuthenticated: status === "authenticated" && userId !== null,
    isLoading: status === "loading",
  };
}
