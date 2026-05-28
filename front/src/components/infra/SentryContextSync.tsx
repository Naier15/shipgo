"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { setSentryRouteContext, syncSentryUserFromAccessToken } from "@/lib/sentryReport";

export default function SentryContextSync() {
  const pathname = usePathname();

  useEffect(() => {
    setSentryRouteContext(pathname);
    syncSentryUserFromAccessToken();
  }, [pathname]);

  return null;
}
