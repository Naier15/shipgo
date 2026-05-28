"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode, Suspense } from "react";
import ClientErrorRelay from "@/components/infra/ClientErrorRelay";
import SentryContextSync from "@/components/infra/SentryContextSync";

const queryClient = new QueryClient();

const Providers = ({ children }: { children: ReactNode }) => {
  return (
    <QueryClientProvider client={queryClient}>
      <ClientErrorRelay>
        <Suspense fallback={null}>
          <SentryContextSync />
        </Suspense>
        {children}
      </ClientErrorRelay>
    </QueryClientProvider>
  );
}

export default Providers;