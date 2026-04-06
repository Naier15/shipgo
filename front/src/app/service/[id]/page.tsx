import { Suspense } from "react";
import ServiceDetailClient from "./ServiceDetailClient";


export default function ServiceDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-b-second text-w-second">
          Загрузка…
        </div>
      }
    >
      <ServiceDetailClient />
    </Suspense>
  );
}
