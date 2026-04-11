"use client";

import { useEffect, useState } from "react";
import Photo, { documentStoragePath } from "@/ui/Photo";
import type { Document } from "@/dto/document";
import type { Service } from "@/components/ServiceSection";
import { apiUrl } from "@/lib/api";
import { telHref } from "@/lib/utils";
import { Building2, FileImage, Phone, Tag, X } from "lucide-react";

function documentImageSrc(doc: Document | undefined): string | undefined {
  const path = documentStoragePath(doc);
  if (!path) return undefined;
  return apiUrl(`/v1/documents/files?storage_path=${encodeURIComponent(path)}`);
}

const ServiceFullCard = ({ service }: { service: Service }) => {
  const [selectedDoc, setSelectedDoc] = useState<Document | undefined>(() =>
    service.documents.find((d) => d.primary) ?? service.documents[0] ?? undefined,
  );
  const [fullscreenOpen, setFullscreenOpen] = useState(false);

  useEffect(() => {
    const next =
      service.documents.find((d) => d.primary) ?? service.documents[0] ?? undefined;
    setSelectedDoc(next);
  }, [service.id]);

  useEffect(() => {
    if (!fullscreenOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreenOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreenOpen]);

  const selectedSrc = documentImageSrc(selectedDoc);

  return (
    <article className="relative overflow-hidden rounded-3xl border-2 border-y-hover/80 bg-b-first">
      <div className="h-1.5 bg-linear-to-r from-y-first/10 via-y-first to-y-first/10" aria-hidden />

      <div className="relative grid grid-cols-5 items-stretch gap-6 px-6 pb-4 pt-10">
        <div className="col-span-2">
          <h1 className="text-balance text-2xl font-bold tracking-tight text-w-first md:text-3xl">
            {service.title}
          </h1>
        </div>
        <div className="col-span-3 flex min-h-0 flex-col gap-3">
          <span className="absolute top-0 right-0 z-10 inline-flex w-fit items-center gap-1 rounded-full border border-y-hover/10 px-3 py-1 text-xs font-medium text-y-first">
            <Tag className="size-3.5" aria-hidden />
            {service.category.title}
          </span>
          <p className="border-l-3 border-y-hover/80 pl-3 text-pretty leading-relaxed">
            {service.description}
          </p>
        </div>
      </div>

      <section
        className="border-t border-y-hover/25 bg-b-second/40 p-6"
        aria-labelledby="supplier-heading"
      >
        <h2 id="supplier-heading" className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-y-first">
          <Building2 className="size-4" aria-hidden />
          Исполнитель
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-y-hover/20 bg-b-first/80 p-4">
            <p className="text-xs text-w-second">Название</p>
            <p className="mt-1 font-semibold text-w-first">{service.supplier.title || "—"}</p>
          </div>
          <div className="rounded-xl border border-y-hover/20 bg-b-first/80 p-4">
            <p className="flex items-center gap-1.5 text-xs text-w-second">
              ИНН
            </p>
            <p className="mt-1 font-mono text-sm font-semibold tracking-wide text-w-first">
              {service.supplier.inn}
            </p>
          </div>
          {service.supplier.phone ? (
            <div className="rounded-xl border border-y-hover/20 bg-b-first/80 p-4 sm:col-span-2">
              <p className="flex items-center gap-1.5 text-xs text-w-second">
                <Phone className="size-3.5" aria-hidden />
                Телефон
              </p>
              <a
                href={`tel:${telHref(service.supplier.phone)}`}
                className="mt-2 inline-flex text-lg font-semibold text-y-first underline-offset-2 hover:underline"
                aria-label={`Позвонить: ${service.supplier.phone}`}
              >
                {service.supplier.phone}
              </a>
            </div>
          ) : null}
        </div>
      </section>

      <section
        className="border-t border-y-hover/25 p-6"
        aria-labelledby="documents-heading"
      >
        <h2
          id="documents-heading"
          className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-y-first"
        >
          <FileImage className="size-4" aria-hidden />
          Документы
        </h2>
        <div className="mb-3">
          {selectedSrc ? (
            <button
              type="button"
              onClick={() => setFullscreenOpen(true)}
              className="group relative w-full overflow-hidden rounded-2xl border border-y-hover/30 bg-b-second/50 text-left outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-y-first"
              aria-label="Открыть документ на весь экран"
            >
              <Photo document={selectedDoc} />
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/20 group-focus-visible:bg-black/25">
                <span className="rounded-full bg-b-first/90 px-3 py-1.5 text-[10px] font-medium text-y-first opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  На весь экран
                </span>
              </span>
            </button>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-y-hover/30 bg-b-second/50">
              <Photo document={selectedDoc} />
            </div>
          )}
        </div>

        {fullscreenOpen && selectedSrc ? (
          <div
            className="fixed inset-0 z-200 flex flex-col bg-black/95"
            role="dialog"
            aria-modal="true"
            aria-label="Просмотр документа"
          >
            <div className="flex shrink-0 justify-end p-3">
              <button
                type="button"
                onClick={() => setFullscreenOpen(false)}
                className="rounded-full p-2 text-w-first transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-y-first"
                aria-label="Закрыть"
              >
                <X className="size-7" />
              </button>
            </div>
            <button
              type="button"
              className="flex min-h-0 flex-1 items-center justify-center p-4"
              onClick={() => setFullscreenOpen(false)}
              aria-label="Закрыть просмотр"
            >
              <img
                src={selectedSrc}
                alt={selectedDoc?.title ?? ""}
                className="max-h-[calc(100dvh-5rem)] max-w-full object-contain"
              />
            </button>
          </div>
        ) : null}
        {service.documents.length > 0 ? (
          <ul className="flex flex-wrap gap-3">
            {service.documents.map((doc) => {
              const src = documentImageSrc(doc);
              const isActive = selectedDoc?.id === doc.id;
              return (
                <li key={doc.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedDoc(doc)}
                    aria-pressed={isActive}
                    aria-label={doc.title || `Документ ${doc.id}`}
                    className={`relative block overflow-hidden rounded-xl border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-y-first ${isActive
                      ? "border-y-first ring-2 ring-y-first/60"
                      : "border-y-hover/30 hover:border-y-hover/60"
                      }`}
                  >
                    {src ? (
                      <img
                        src={src}
                        alt=""
                        className="h-20 w-20 object-cover sm:h-24 sm:w-24"
                      />
                    ) : (
                      <div className="flex h-20 w-20 items-center justify-center bg-b-second text-xs text-w-second sm:h-24 sm:w-24">
                        —
                      </div>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

        ) : null}
      </section>
    </article>
  );
};

export default ServiceFullCard;
