import type { Metadata } from "next";
import { Suspense } from "react";
import { fetchServiceForSeo } from "@/lib/serverApi";
import {
  buildOpenGraph,
  buildTwitter,
  noIndexRobots,
  SITE_NAME,
} from "@/lib/site";
import ServiceDetailClient from "@/components/service/ServiceDetailClient";

type ServiceDetailPageProps = {
  params: Promise<{ id: string }>;
};

function buildServiceDescription(service: {
  title: string;
  description?: string | null;
  category?: { title: string };
}): string {
  const trimmed = service.description?.trim();
  if (trimmed) {
    return trimmed.length > 160 ? `${trimmed.slice(0, 157)}…` : trimmed;
  }
  const categoryPart = service.category?.title
    ? ` Категория: ${service.category.title}.`
    : "";
  return `Услуга «${service.title}» на ${SITE_NAME}.${categoryPart}`;
}

export async function generateMetadata({
  params,
}: ServiceDetailPageProps): Promise<Metadata> {
  const { id } = await params;

  if (id === "0") {
    return {
      title: "Новая услуга",
      description: `Создание новой услуги в ${SITE_NAME}.`,
      robots: noIndexRobots,
    };
  }

  const service = await fetchServiceForSeo(id);
  if (!service) {
    return {
      title: "Услуга",
      description: `Карточка услуги на ${SITE_NAME}.`,
    };
  }

  const title = service.category?.title
    ? `${service.title} — ${service.category.title}`
    : service.title;
  const description = buildServiceDescription(service);
  const path = `/service/${id}`;

  return {
    title,
    description,
    alternates: {
      canonical: path,
    },
    openGraph: buildOpenGraph(`${title} | ${SITE_NAME}`, description, path),
    twitter: buildTwitter(`${title} | ${SITE_NAME}`, description),
  };
}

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
