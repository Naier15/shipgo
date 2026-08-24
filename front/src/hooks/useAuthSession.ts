"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { decodeJwtPayload } from "@/lib/authTokens";

export type AuthSessionStatus = "loading" | "authenticated" | "guest";

function readSessionFromStorage(): { userId: number | null; isAdmin: boolean; hasToken: boolean } {
  if (typeof window === "undefined") {
    return { userId: null, isAdmin: false, hasToken: false };
  }
  const accessToken = localStorage.getItem("access_token");
  if (!accessToken) {
    return { userId: null, isAdmin: false, hasToken: false };
  }
  const payload = decodeJwtPayload(accessToken);
  const parsedUserId = Number(payload?.sub);
  if (!Number.isInteger(parsedUserId) || parsedUserId <= 0) {
    return { userId: null, isAdmin: false, hasToken: true };
  }
  return { userId: parsedUserId, isAdmin: Boolean(payload?.admin), hasToken: true };
}

export function useAuthSession(options?: { requireAuth?: boolean }) {
  const router = useRouter();
  const requireAuth = options?.requireAuth ?? false;
  const initial = readSessionFromStorage();
  const [userId, setUserId] = useState<number | null>(initial.userId);
  const [isAdmin, setIsAdmin] = useState(initial.isAdmin);
  const [status, setStatus] = useState<AuthSessionStatus>(() => {
    if (initial.userId != null) return "authenticated";
    if (typeof window === "undefined") return "loading";
    return "guest";
  });

  useEffect(() => {
    const session = readSessionFromStorage();
    if (session.userId == null) {
      if (session.hasToken) {
        localStorage.removeItem("access_token");
      }
      setUserId(null);
      setIsAdmin(false);
      setStatus("guest");
      if (requireAuth) {
        router.replace("/sign-in");
      }
      return;
    }

    setUserId(session.userId);
    setIsAdmin(session.isAdmin);
    setStatus("authenticated");
  }, [requireAuth, router]);

  return {
    userId,
    isAdmin,
    status,
    isAuthenticated: status === "authenticated" && userId !== null,
    isLoading: status === "loading",
  };
}
