import { Suspense } from "react";
import ServiceDetailClient from "./ServiceDetailClient";

export default function ServiceDetailPage() {
  return (
    <div className="fixed inset-0 z-0 flex h-dvh min-h-0 flex-col overflow-hidden bg-b-first">
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <Suspense
          fallback={
            <div className="flex min-h-0 flex-1 items-center justify-center bg-b-second text-w-second">
              Загрузка…
            </div>
          }
        >
          <ServiceDetailClient />
        </Suspense>
      </div>
    </div>
  );
}
