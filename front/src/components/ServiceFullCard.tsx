"use client";

import { useEffect, useMemo, useState } from "react";
import Viewer, { getSource, isPdf } from "@/components/Viewer";
import type { Document } from "@/dto/document";
import type { Service } from "@/components/ServiceSection";
import { apiUrl } from "@/lib/api";
import { telHref } from "@/lib/utils";
import DocumentFullscreenViewer from "@/components/DocumentFullscreenViewer";
import EditingField from "@/components/EditingField";
import { Building2, Check, FileImage, FilePlus2, FileText, Pencil, Phone, Share2, Tag, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useServiceEditorStore } from "@/store/serviceEditorStore";

type CategoryOption = {
  id: number;
  title: string;
};

const ServiceFullCard = ({ service }: { service: Service }) => {
  const isEdited = useServiceEditorStore((state) => state.isEditMode);
  const canEdit = useServiceEditorStore((state) => state.canEdit);
  const saveRequestId = useServiceEditorStore((state) => state.saveRequestId);
  const completeSave = useServiceEditorStore((state) => state.completeSave);
  const documentChanges = useServiceEditorStore((state) => state.documentChanges);
  const queueDocumentCreate = useServiceEditorStore((state) => state.queueDocumentCreate);
  const updateDocumentCreate = useServiceEditorStore((state) => state.updateDocumentCreate);
  const removeDocumentCreate = useServiceEditorStore((state) => state.removeDocumentCreate);
  const queueDocumentDelete = useServiceEditorStore((state) => state.queueDocumentDelete);
  const queueDocumentUpdate = useServiceEditorStore((state) => state.queueDocumentUpdate);
  const clearDocumentUpdate = useServiceEditorStore((state) => state.clearDocumentUpdate);
  const resetDocumentChanges = useServiceEditorStore((state) => state.resetDocumentChanges);
  const [selectedDoc, setSelectedDoc] = useState<Document | undefined>(() =>
    service.documents.find((d) => d.primary) ?? service.documents[0] ?? undefined,
  );
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [addDocumentModalOpen, setAddDocumentModalOpen] = useState(false);
  const [editDocumentModalOpen, setEditDocumentModalOpen] = useState(false);
  const [editingDocumentId, setEditingDocumentId] = useState<number | null>(null);
  const [editingDocumentTitle, setEditingDocumentTitle] = useState("");
  const [editingDocumentPrimary, setEditingDocumentPrimary] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [title, setTitle] = useState(service.title);
  const [description, setDescription] = useState(service.description ?? "");
  const [category, setCategory] = useState(service.category);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [isCategoriesLoading, setIsCategoriesLoading] = useState(false);
  const [queuedDocumentPreviewUrls, setQueuedDocumentPreviewUrls] = useState<string[]>([]);
  const [newDocumentTitle, setNewDocumentTitle] = useState("");
  const [newDocumentFile, setNewDocumentFile] = useState<File | null>(null);
  const [newDocumentPrimary, setNewDocumentPrimary] = useState(false);
  const [isPersisting, setIsPersisting] = useState(false);

  const createdDocumentChanges = useMemo(
    () => documentChanges.filter((change) => change.kind === "create"),
    [documentChanges],
  );
  const deletedDocumentIds = useMemo(
    () => new Set(documentChanges.filter((change) => change.kind === "delete").map((change) => change.documentId)),
    [documentChanges],
  );
  const updatedDocumentMap = useMemo(
    () => new Map(documentChanges
      .filter((change) => change.kind === "update")
      .map((change) => [change.documentId, change])),
    [documentChanges],
  );
  const visibleDocuments = useMemo(() => (
    service.documents
      .filter((doc) => !deletedDocumentIds.has(doc.id))
      .map((doc) => {
        const queuedUpdate = updatedDocumentMap.get(doc.id);
        if (!queuedUpdate) return doc;
        return {
          ...doc,
          title: queuedUpdate.title,
          primary: queuedUpdate.primary,
        };
      })
  ), [service.documents, deletedDocumentIds, updatedDocumentMap]);

  useEffect(() => {
    resetDocumentChanges();
    const next =
      service.documents.find((d) => d.primary) ?? service.documents[0] ?? undefined;
    setSelectedDoc(next);
  }, [service.id, service.documents, resetDocumentChanges]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setShareUrl(window.location.href);
  }, [service.id]);

  useEffect(() => {
    setTitle(service.title);
    setDescription(service.description ?? "");
    setCategory(service.category);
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

  useEffect(() => {
    if (!categoryModalOpen || categories.length > 0) return;

    let cancelled = false;
    const fetchCategories = async () => {
      setIsCategoriesLoading(true);
      try {
        const response = await fetch(apiUrl("/v1/categories"));
        if (!response.ok) {
          return;
        }
        const data = (await response.json()) as CategoryOption[];
        if (!cancelled) {
          setCategories(data);
        }
      } finally {
        if (!cancelled) {
          setIsCategoriesLoading(false);
        }
      }
    };

    void fetchCategories();
    return () => {
      cancelled = true;
    };
  }, [categoryModalOpen, categories.length]);

  useEffect(() => {
    const urls = createdDocumentChanges.map((doc) => URL.createObjectURL(doc.file));
    setQueuedDocumentPreviewUrls(urls);
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [createdDocumentChanges]);

  useEffect(() => {
    setSelectedDoc((current) => {
      if (visibleDocuments.length === 0) return undefined;
      if (!current) {
        return visibleDocuments.find((doc) => doc.primary) ?? visibleDocuments[0];
      }
      const next = visibleDocuments.find((doc) => doc.id === current.id);
      return next ?? visibleDocuments.find((doc) => doc.primary) ?? visibleDocuments[0];
    });
  }, [visibleDocuments]);

  const selectedSrc = getSource(selectedDoc);
  const selectedIsPdf = isPdf(selectedDoc);
  const selectedDocIndex = visibleDocuments.findIndex((doc) => doc.id === selectedDoc?.id);
  const hasPrevDoc = selectedDocIndex > 0;
  const hasNextDoc = selectedDocIndex >= 0 && selectedDocIndex < visibleDocuments.length - 1;

  const openPrevDoc = () => {
    if (!hasPrevDoc) return;
    setSelectedDoc(visibleDocuments[selectedDocIndex - 1]);
  };

  const openNextDoc = () => {
    if (!hasNextDoc) return;
    setSelectedDoc(visibleDocuments[selectedDocIndex + 1]);
  };

  const canChoosePrimary = Boolean(
    newDocumentFile &&
    (
      newDocumentFile.type.startsWith("image/") ||
      /\.(png|jpe?g|gif|webp|bmp)$/i.test(newDocumentFile.name)
    ),
  );

  const resetNewDocumentForm = () => {
    setNewDocumentTitle("");
    setNewDocumentFile(null);
    setNewDocumentPrimary(false);
  };

  const queueDocumentForSave = () => {
    if (!newDocumentFile) return;
    const fallbackTitle = newDocumentFile.name.replace(/\.[^.]+$/, "");
    queueDocumentCreate({
      clientId: crypto.randomUUID(),
      title: newDocumentTitle.trim() || fallbackTitle,
      file: newDocumentFile,
      primary: canChoosePrimary ? newDocumentPrimary : false,
    });
    if (canChoosePrimary && newDocumentPrimary) {
      visibleDocuments.forEach((doc) => {
        if (!doc.primary) return;
        const original = service.documents.find((item) => item.id === doc.id);
        if (!original) return;
        const queuedUpdate = updatedDocumentMap.get(doc.id);
        const nextTitle = queuedUpdate?.title ?? original.title;
        if (nextTitle === original.title && original.primary === false) {
          clearDocumentUpdate(doc.id);
          return;
        }
        queueDocumentUpdate({
          documentId: doc.id,
          title: nextTitle,
          primary: false,
        });
      });
    }
    setAddDocumentModalOpen(false);
    resetNewDocumentForm();
  };

  const queueExistingDocumentRemoval = (documentId: number) => {
    queueDocumentDelete(documentId);
  };

  const openEditDocumentModal = (doc: Document) => {
    const queuedUpdate = updatedDocumentMap.get(doc.id);
    setEditingDocumentId(doc.id);
    setEditingDocumentTitle(queuedUpdate?.title ?? doc.title);
    setEditingDocumentPrimary(queuedUpdate?.primary ?? doc.primary);
    setEditDocumentModalOpen(true);
  };

  const applyDocumentUpdateQueue = () => {
    if (editingDocumentId === null) return;
    const original = service.documents.find((doc) => doc.id === editingDocumentId);
    if (!original) return;

    const nextTitle = editingDocumentTitle.trim() || original.title;
    if (editingDocumentPrimary) {
      createdDocumentChanges.forEach((change) => {
        if (!change.primary) return;
        updateDocumentCreate(change.clientId, { primary: false });
      });
      visibleDocuments.forEach((doc) => {
        if (doc.id === editingDocumentId || !doc.primary) return;
        const source = service.documents.find((item) => item.id === doc.id);
        if (!source) return;
        const queuedUpdate = updatedDocumentMap.get(doc.id);
        const docTitle = queuedUpdate?.title ?? source.title;
        if (docTitle === source.title && source.primary === false) {
          clearDocumentUpdate(doc.id);
          return;
        }
        queueDocumentUpdate({
          documentId: doc.id,
          title: docTitle,
          primary: false,
        });
      });
    }

    if (nextTitle === original.title && editingDocumentPrimary === original.primary) {
      clearDocumentUpdate(editingDocumentId);
    } else {
      queueDocumentUpdate({
        documentId: editingDocumentId,
        title: nextTitle,
        primary: editingDocumentPrimary,
      });
    }
    setEditDocumentModalOpen(false);
  };

  const removeQueuedDocumentFromQueue = (clientId: string) => {
    removeDocumentCreate(clientId);
  };

  const persistChanges = async () => {
    if (!isEdited || isPersisting) return;
    setIsPersisting(true);
    const accessToken = localStorage.getItem("access_token");
    try {
      const serviceUpdate = await fetch(apiUrl(`/v1/services?service_id=${service.id}`), {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        credentials: "include",
        body: JSON.stringify({
          title: title.trim(),
          description,
          category_id: category.id,
        }),
      });
      if (!serviceUpdate.ok) {
        completeSave({ success: false, message: "Не удалось сохранить изменения услуги" });
        return;
      }

      const deleteChanges = documentChanges.filter((change) => change.kind === "delete");
      const updateChanges = documentChanges.filter((change) => change.kind === "update");
      const createChanges = documentChanges.filter((change) => change.kind === "create");

      for (const change of deleteChanges) {
        const documentDelete = await fetch(apiUrl(`/v1/documents/${change.documentId}`), {
          method: "DELETE",
          headers: {
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
          credentials: "include",
        });
        if (!documentDelete.ok) {
          completeSave({ success: false, message: "Не удалось удалить документы из очереди" });
          return;
        }
      }

      for (const change of updateChanges) {
        const formData = new FormData();
        formData.append("title", change.title);
        formData.append("primary", String(change.primary));

        const documentUpdate = await fetch(apiUrl(`/v1/documents/${change.documentId}`), {
          method: "PUT",
          headers: {
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
          credentials: "include",
          body: formData,
        });
        if (!documentUpdate.ok) {
          completeSave({ success: false, message: "Не удалось обновить документы из очереди" });
          return;
        }
      }

      for (const change of createChanges) {
        const formData = new FormData();
        formData.append("service_id", String(service.id));
        formData.append("title", change.title);
        formData.append("primary", String(change.primary));
        formData.append("file", change.file);

        const documentCreate = await fetch(apiUrl("/v1/documents"), {
          method: "POST",
          headers: {
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
          credentials: "include",
          body: formData,
        });
        if (!documentCreate.ok) {
          completeSave({ success: false, message: "Не удалось сохранить документы из очереди" });
          return;
        }
      }

      resetDocumentChanges();
      completeSave({ success: true, message: "Изменения сохранены" });
    } catch {
      completeSave({ success: false, message: "Ошибка сети при сохранении" });
    } finally {
      setIsPersisting(false);
    }
  };

  useEffect(() => {
    if (saveRequestId === 0) return;
    void persistChanges();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saveRequestId]);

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
            inputClassName="w-full rounded-md border border-y-hover/80 bg-b-second px-3 py-2 text-2xl font-bold tracking-tight text-w-first outline-none"
            applyAriaLabel="Применить изменения названия"
            cancelAriaLabel="Отменить изменения названия"
          />
        </div>
        <div className="col-span-3 flex min-h-0 flex-col gap-3">
          {isEdited ? (
            <button
              type="button"
              onClick={() => setCategoryModalOpen(true)}
              className="absolute top-0 right-0 z-10 inline-flex w-fit items-center gap-1 rounded-full border border-y-hover/10 px-3 py-1 text-xs font-medium text-y-first hover:bg-b-second/70"
            >
              <Tag className="size-3.5" aria-hidden />
              {category.title}
            </button>
          ) : (
            <span className="absolute top-0 right-0 z-10 inline-flex w-fit items-center gap-1 rounded-full border border-y-hover/10 px-3 py-1 text-xs font-medium text-y-first">
              <Tag className="size-3.5" aria-hidden />
              {category.title}
            </span>
          )}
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

        {isEdited || visibleDocuments.length > 0 ? (
          <ul className={`flex flex-wrap ${isEdited ? "gap-3 sm:gap-8" : "gap-3"}`}>
            {isEdited && (
              <li>
                <button
                  type="button"
                  onClick={() => setAddDocumentModalOpen(true)}
                  aria-label="Добавить новый документ"
                  className="relative block overflow-hidden rounded-xl border-2 border-dashed border-y-first/60 bg-b-second/60 transition-colors hover:border-y-first hover:bg-b-second"
                >
                  <div className="flex h-20 w-20 items-center justify-center text-y-first sm:h-24 sm:w-24">
                    <FilePlus2 className="size-7" />
                  </div>
                  {createdDocumentChanges.length > 0 ? (
                    <span className="absolute -right-2 -top-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-y-first px-1 text-[10px] font-semibold text-b-first">
                      {createdDocumentChanges.length}
                    </span>
                  ) : null}
                </button>
              </li>
            )}
            {visibleDocuments.map((doc) => {
              const src = getSource(doc);
              const isActive = selectedDoc?.id === doc.id;
              const hasQueuedUpdate = updatedDocumentMap.has(doc.id);
              return (
                <li key={doc.id}>
                  <div className="relative">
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
                      {hasQueuedUpdate ? (
                        <span className="absolute top-1 left-1 rounded bg-b-first/80 px-1.5 py-0.5 text-[10px] text-y-first">
                          изменится
                        </span>
                      ) : null}
                    </button>
                    {canEdit && doc.primary ? (
                      <span className="absolute -bottom-2 -left-2 inline-flex size-5 items-center justify-center rounded-full border border-y-hover/40 bg-b-first text-y-first">
                        <Check className="size-4" />
                      </span>
                    ) : null}
                    {isEdited ? (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          openEditDocumentModal(doc);
                        }}
                        className="absolute -left-2 -top-2 inline-flex size-5 items-center justify-center rounded-full border border-y-hover/40 bg-b-first text-w-second transition-colors hover:bg-b-second hover:text-w-first"
                        aria-label={`Изменить ${doc.title || `документ ${doc.id}`}`}
                      >
                        <Pencil className="size-4" />
                      </button>
                    ) : null}
                    {isEdited ? (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          queueExistingDocumentRemoval(doc.id);
                        }}
                        className="absolute -right-2 -top-2 inline-flex size-5 items-center justify-center rounded-full border border-y-hover/40 bg-b-first text-w-second transition-colors hover:bg-b-second hover:text-w-first"
                        aria-label={`Удалить ${doc.title || `документ ${doc.id}`} в очередь удаления`}
                      >
                        <X className="size-4" />
                      </button>
                    ) : null}
                  </div>
                </li>
              );
            })}
            {createdDocumentChanges.map((queued, index) => {
              const previewUrl = queuedDocumentPreviewUrls[index];
              const isImage = queued.file.type.startsWith("image/");
              return (
                <li key={queued.clientId}>
                  <div className="relative">
                    <div className="relative block overflow-hidden rounded-xl border-2 border-dashed border-y-first/60 bg-b-second/40">
                      {isImage && previewUrl ? (
                        <img
                          src={previewUrl}
                          alt={queued.title}
                          className="h-20 w-20 object-cover sm:h-24 sm:w-24"
                        />
                      ) : (
                        <div className="flex h-20 w-20 items-center justify-center bg-b-second text-y-first sm:h-24 sm:w-24">
                          <FileText className="size-7" />
                        </div>
                      )}
                      <span className="absolute bottom-1 right-1 rounded bg-b-first/80 px-1.5 py-0.5 text-[10px] text-y-first">
                        в очереди
                      </span>
                    </div>
                    {canEdit && queued.primary ? (
                      <span className="absolute -bottom-2 -left-2 inline-flex size-5 items-center justify-center rounded-full border border-y-hover/40 bg-b-first text-y-first">
                        <Check className="size-4" />
                      </span>
                    ) : null}
                    {isEdited ? (
                      <button
                        type="button"
                        onClick={() => removeQueuedDocumentFromQueue(queued.clientId)}
                        className="absolute -right-2 -top-2 inline-flex size-5 items-center justify-center rounded-full border border-y-hover/40 bg-b-first text-w-second transition-colors hover:bg-b-second hover:text-w-first"
                        aria-label={`Убрать ${queued.title} из очереди`}
                      >
                        <X className="size-4" />
                      </button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}

        <p className="mt-2 text-sm font-medium text-y-first text-center uppercase tracking-wider">
          {selectedDoc?.title}
        </p>
        <div className="mt-2">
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
      {categoryModalOpen ? (
        <div
          className="fixed inset-0 z-250 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Выбор категории услуги"
          onClick={() => setCategoryModalOpen(false)}
        >
          <div
            className="relative w-full max-w-md rounded-2xl border border-y-hover/40 bg-b-first p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setCategoryModalOpen(false)}
              className="absolute right-3 top-3 rounded-full p-1 text-w-second transition-colors hover:bg-b-second hover:text-w-first"
              aria-label="Закрыть окно выбора категории"
            >
              <X className="size-5" />
            </button>

            <h3 className="mb-5 text-center text-xl font-semibold text-w-first">Выберите категорию</h3>

            {isCategoriesLoading ? (
              <p className="text-center text-sm text-w-second">Загружаем категории...</p>
            ) : (
              <ul className="space-y-2">
                {categories.map((option) => (
                  <li key={option.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setCategory(option);
                        setCategoryModalOpen(false);
                      }}
                      className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                        category.id === option.id
                          ? "border-y-first bg-y-first/10 text-y-first"
                          : "border-y-hover/30 text-w-first hover:bg-b-second"
                      }`}
                    >
                      {option.title}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
      {editDocumentModalOpen ? (
        <div
          className="fixed inset-0 z-250 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Изменение документа"
          onClick={() => setEditDocumentModalOpen(false)}
        >
          <div
            className="relative w-full max-w-md rounded-2xl border border-y-hover/40 bg-b-first p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setEditDocumentModalOpen(false)}
              className="absolute right-3 top-3 rounded-full p-1 text-w-second transition-colors hover:bg-b-second hover:text-w-first"
              aria-label="Закрыть окно изменения документа"
            >
              <X className="size-5" />
            </button>

            <h3 className="mb-4 text-center text-xl font-semibold text-w-first">Изменить документ</h3>
            <div className="space-y-4">
              <label className="block space-y-2">
                <span className="text-sm text-w-second">Название</span>
                <input
                  type="text"
                  value={editingDocumentTitle}
                  onChange={(event) => setEditingDocumentTitle(event.target.value)}
                  placeholder="Введите название документа"
                  className="w-full rounded-md border border-y-hover/40 bg-b-second px-3 py-2 text-w-first outline-none"
                />
              </label>

              <label className="flex items-center gap-2 text-sm text-w-first">
                <input
                  type="checkbox"
                  checked={editingDocumentPrimary}
                  onChange={(event) => setEditingDocumentPrimary(event.target.checked)}
                  className="accent-y-first"
                />
                Сделать основным
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={applyDocumentUpdateQueue}
                className="rounded-md border border-y-hover/40 px-4 py-2 text-sm font-medium text-w-first hover:bg-b-second"
              >
                Добавить в очередь
              </button>
              <button
                type="button"
                onClick={() => setEditDocumentModalOpen(false)}
                className="rounded-md border border-y-hover/40 px-4 py-2 text-sm font-medium text-w-first hover:bg-b-second"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {addDocumentModalOpen ? (
        <div
          className="fixed inset-0 z-250 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Добавление нового документа"
          onClick={() => {
            setAddDocumentModalOpen(false);
            resetNewDocumentForm();
          }}
        >
          <div
            className="relative w-full max-w-md rounded-2xl border border-y-hover/40 bg-b-first p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                setAddDocumentModalOpen(false);
                resetNewDocumentForm();
              }}
              className="absolute right-3 top-3 rounded-full p-1 text-w-second transition-colors hover:bg-b-second hover:text-w-first"
              aria-label="Закрыть окно добавления документа"
            >
              <X className="size-5" />
            </button>

            <h3 className="mb-4 text-center text-xl font-semibold text-w-first">Новый документ</h3>

            <div className="space-y-4">
              <label className="block space-y-2">
                <span className="text-sm text-w-second">Название</span>
                <input
                  type="text"
                  value={newDocumentTitle}
                  onChange={(event) => setNewDocumentTitle(event.target.value)}
                  placeholder="Введите название документа"
                  className="w-full rounded-md border border-y-hover/40 bg-b-second px-3 py-2 text-w-first outline-none"
                />
              </label>

              <label className="block space-y-2">
                <span className="text-sm text-w-second">Файл</span>
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.pdf,.gif,.webp,.bmp"
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    setNewDocumentFile(file);
                    if (!file) {
                      setNewDocumentPrimary(false);
                    }
                  }}
                  className="w-full rounded-md border border-y-hover/40 bg-b-second px-3 py-2 text-w-first file:mr-3 file:rounded-md file:border-0 file:bg-y-first file:px-3 file:py-1 file:text-b-first"
                />
              </label>

              {canChoosePrimary ? (
                <label className="flex items-center gap-2 text-sm text-w-first">
                  <input
                    type="checkbox"
                    checked={newDocumentPrimary}
                    onChange={(event) => setNewDocumentPrimary(event.target.checked)}
                    className="accent-y-first"
                  />
                  Сделать основным
                </label>
              ) : null}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={queueDocumentForSave}
                disabled={!newDocumentFile}
                className="rounded-md border border-y-hover/40 px-4 py-2 text-sm font-medium text-w-first hover:bg-b-second disabled:cursor-not-allowed disabled:opacity-50"
              >
                Сохранить
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddDocumentModalOpen(false);
                  resetNewDocumentForm();
                }}
                className="rounded-md border border-y-hover/40 px-4 py-2 text-sm font-medium text-w-first hover:bg-b-second"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </article>
  );
};

export default ServiceFullCard;
