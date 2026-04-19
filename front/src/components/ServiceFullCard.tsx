"use client";

import { useEffect, useState } from "react";
import Viewer, { getSource, isPdf } from "@/components/Viewer";
import type { Document } from "@/dto/document";
import type { Service } from "@/components/ServiceSection";
import { telHref } from "@/lib/utils";
import DocumentFullscreenViewer from "@/components/DocumentFullscreenViewer";
import EditingField from "@/components/EditingField";
import { Building2, FileImage, FileText, PencilLine, Phone, Share2, Tag, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";


const ServiceFullCard = ({ service, isEdited = false }: { service: Service; isEdited?: boolean }) => {
  const [selectedDoc, setSelectedDoc] = useState<Document | undefined>(() =>
    service.documents.find((d) => d.primary) ?? service.documents[0] ?? undefined,
  );
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [title, setTitle] = useState(service.title);
  const [description, setDescription] = useState(service.description ?? "");

  useEffect(() => {
    const next =
      service.documents.find((d) => d.primary) ?? service.documents[0] ?? undefined;
    setSelectedDoc(next);
  }, [service.id]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setShareUrl(window.location.href);
  }, [service.id]);

  useEffect(() => {
    setTitle(service.title);
    setDescription(service.description ?? "");
  }, [service.id, service.title, service.description]);

  useEffect(() => {
    if (!shareModalOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShareModalOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shareModalOpen]);

  const selectedSrc = getSource(selectedDoc);
  const selectedIsPdf = isPdf(selectedDoc);
  const selectedDocIndex = service.documents.findIndex((doc) => doc.id === selectedDoc?.id);
  const hasPrevDoc = selectedDocIndex > 0;
  const hasNextDoc = selectedDocIndex >= 0 && selectedDocIndex < service.documents.length - 1;

  const openPrevDoc = () => {
    if (!hasPrevDoc) return;
    setSelectedDoc(service.documents[selectedDocIndex - 1]);
  };

  const openNextDoc = () => {
    if (!hasNextDoc) return;
    setSelectedDoc(service.documents[selectedDocIndex + 1]);
  };

  return (
    <article className="relative overflow-hidden rounded-3xl border-2 border-y-hover/80 bg-b-first">
      <div className="h-1.5 bg-linear-to-r from-y-first/10 via-y-first to-y-first/10" aria-hidden />

      <div className="relative grid grid-cols-5 items-stretch gap-6 px-6 pb-4 pt-10">
        <div className="col-span-2">
          <EditingField
            isEdited={isEdited}
            value={title}
            onApply={(nextValue) => {
              setTitle((previous) => nextValue.trim() || previous);
            }}
            readTag="h1"
            multiline={false}
            className="text-balance text-2xl font-bold tracking-tight text-w-first md:text-3xl"
            inputClassName="w-full rounded-md border border-white bg-b-second px-3 py-2 text-2xl font-bold tracking-tight text-w-first outline-none"
            applyAriaLabel="Применить изменения названия"
            cancelAriaLabel="Отменить изменения названия"
          />
        </div>
        <div className="col-span-3 flex min-h-0 flex-col gap-3">
          {isEdited && (
            <span className="absolute top-0 left-0 z-10 inline-flex w-fit items-center gap-1 rounded-full border border-y-hover/10 px-3 py-1 text-xs font-medium text-y-first">
              <PencilLine className="size-3.5" aria-hidden />
              Редактирование включено
            </span>
          )}
          <span className="absolute top-0 right-0 z-10 inline-flex w-fit items-center gap-1 rounded-full border border-y-hover/10 px-3 py-1 text-xs font-medium text-y-first">
            <Tag className="size-3.5" aria-hidden />
            {service.category.title}
          </span>
          <EditingField
            isEdited={isEdited}
            value={description}
            onApply={setDescription}
            className="border-l-3 border-y-hover/80 pl-3 text-pretty leading-relaxed whitespace-pre-wrap"
          />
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

        {service.documents.length > 0 ? (
          <ul className="flex flex-wrap gap-3">
            {service.documents.map((doc) => {
              const src = getSource(doc);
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
                      isPdf(doc) ? (
                        <div className="flex h-20 w-20 items-center justify-center bg-b-second text-y-first sm:h-24 sm:w-24">
                          <FileText className="size-7" />
                        </div>
                      ) : (
                        <img
                          src={src}
                          alt=""
                          className="h-20 w-20 object-cover sm:h-24 sm:w-24"
                        />
                      )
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

        <div className="mt-3">
          {selectedSrc ? (
            <button
              type="button"
              onClick={() => setFullscreenOpen(true)}
              className="group relative w-full overflow-hidden rounded-2xl border border-y-hover/30 bg-b-second/50 text-left outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-y-first"
              aria-label="Открыть документ на весь экран"
            >
              {selectedIsPdf ? (
                fullscreenOpen ? (
                  <div className="h-112 w-full rounded-xl bg-b-second/70" aria-hidden />
                ) : (
                  <iframe
                    src={selectedSrc}
                    title={selectedDoc?.title || "PDF документ"}
                    className="h-112 w-full rounded-xl pointer-events-none"
                  />
                )
              ) : (
                <Viewer document={selectedDoc} />
              )}
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/20 group-focus-visible:bg-black/25">
                <span className="rounded-full bg-b-first/90 px-3 py-1.5 text-[10px] font-medium text-y-first opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  На весь экран
                </span>
              </span>
            </button>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-y-hover/30 bg-b-second/50">
              <Viewer document={selectedDoc} />
            </div>
          )}
        </div>

        {fullscreenOpen && selectedSrc ? (
          <DocumentFullscreenViewer
            src={selectedSrc}
            alt={selectedDoc?.title ?? ""}
            hasPrev={hasPrevDoc}
            hasNext={hasNextDoc}
            onPrev={openPrevDoc}
            onNext={openNextDoc}
            onClose={() => setFullscreenOpen(false)}
          />
        ) : null}

        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => setShareModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-y-hover/40 px-6 py-2 text-sm font-semibold text-y-first transition-colors hover:bg-y-hover hover:text-b-first focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-y-first"
          >
            <Share2 className="size-4" aria-hidden />
            Поделиться
          </button>
        </div>
      </section>

      {shareModalOpen ? (
        <div
          className="fixed inset-0 z-250 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Поделиться страницей услуги"
          onClick={() => setShareModalOpen(false)}
        >
          <div
            className="relative w-full max-w-md rounded-2xl border border-y-hover/40 bg-b-first p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShareModalOpen(false)}
              className="absolute right-3 top-3 rounded-full p-1 text-w-second transition-colors hover:bg-b-second hover:text-w-first"
              aria-label="Закрыть окно шаринга"
            >
              <X className="size-5" />
            </button>

            <h3 className="mb-2 text-center text-xl font-semibold text-w-first">Поделиться услугой</h3>
            <p className="mb-5 text-center text-sm text-w-second">
              Отсканируйте QR-код, чтобы открыть текущую страницу.
            </p>

            <div className="mx-auto flex w-fit items-center justify-center rounded-2xl bg-white p-4">
              <QRCodeSVG value={shareUrl || `https://shipgo.local/service/${service.id}`} size={240} />
            </div>
          </div>
        </div>
      ) : null}
    </article>
  );
};

export default ServiceFullCard;
