"use client";

import { useEffect } from "react";
import Viewer, {
  DocumentEmptyState,
  getSource,
  isPdf,
  StorageImage,
  THUMBNAIL_DOC_ICON_CLASS,
  useStorageResourceAvailable,
} from "@/components/Viewer";
import DocumentFullscreenViewer from "@/components/DocumentFullscreenViewer";
import { Check, FileImage, FilePlus2, FileText, Pencil, Share2, X } from "lucide-react";
import type { Document } from "@/dto/document";
import type { DocumentCreateChange, DocumentUpdateChange } from "@/store/serviceEditorStore";

const ENLARGED_PREVIEW_IMAGE_CLASS =
  "mx-auto block h-auto max-h-[min(70vh,28rem)] w-full rounded-xl object-contain";
const ENLARGED_PREVIEW_EMPTY_CLASS =
  "flex min-h-40 w-full items-center justify-center rounded-xl text-y-first";

type ServiceDocumentsPanelProps = {
  isEdited: boolean;
  canEdit: boolean;
  canShare?: boolean;
  visibleDocuments: Document[];
  selectedDoc?: Document;
  updatedDocumentMap: Map<number, DocumentUpdateChange>;
  createdDocumentChanges: DocumentCreateChange[];
  queuedDocumentPreviewUrls: string[];
  fullscreenOpen: boolean;
  onOpenAddModal: () => void;
  onSelectDoc: (doc: Document) => void;
  onOpenEditDoc: (doc: Document) => void;
  onQueueRemoveExistingDoc: (documentId: number) => void;
  onRemoveQueuedDoc: (clientId: string) => void;
  onOpenFullscreen: () => void;
  onCloseFullscreen: () => void;
  hasPrevDoc: boolean;
  hasNextDoc: boolean;
  onPrevDoc: () => void;
  onNextDoc: () => void;
  onOpenShare: () => void;
};

const ServiceDocumentsPanel = ({
  isEdited,
  canEdit,
  canShare = true,
  visibleDocuments,
  selectedDoc,
  updatedDocumentMap,
  createdDocumentChanges,
  queuedDocumentPreviewUrls,
  fullscreenOpen,
  onOpenAddModal,
  onSelectDoc,
  onOpenEditDoc,
  onQueueRemoveExistingDoc,
  onRemoveQueuedDoc,
  onOpenFullscreen,
  onCloseFullscreen,
  hasPrevDoc,
  hasNextDoc,
  onPrevDoc,
  onNextDoc,
  onOpenShare,
}: ServiceDocumentsPanelProps) => {
  const selectedSrc = getSource(selectedDoc);
  const selectedIsPdf = isPdf(selectedDoc);
  const fetchedPreviewAvailable = useStorageResourceAvailable(selectedSrc);
  const selectedPreviewAvailable =
    selectedIsPdf && Boolean(selectedSrc) ? true : fetchedPreviewAvailable;
  // Пока идёт проверка (null), блок превью не убираем — иначе схлопывается высота и страница прыгает вверх.
  const showEnlargedPreview = Boolean(selectedSrc) && selectedPreviewAvailable !== false;

  useEffect(() => {
    if (fullscreenOpen && selectedPreviewAvailable === false) {
      onCloseFullscreen();
    }
  }, [fullscreenOpen, selectedPreviewAvailable, onCloseFullscreen]);

  return (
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
        <ul className={`flex flex-wrap ${isEdited ? "gap-7" : "gap-3"}`}>
          {isEdited && (
            <li>
              <button
                type="button"
                onClick={onOpenAddModal}
                aria-label="Добавить новый документ"
                className="relative block overflow-hidden rounded-xl border-2 border-dashed border-y-first/60 bg-b-second/60 transition-colors hover:border-y-first hover:bg-b-second"
              >
                <div className="flex h-20 w-20 items-center justify-center text-y-first sm:h-24 sm:w-24">
                  <FilePlus2 className="size-7 " />
                </div>
              </button>
            </li>
          )}
          {isEdited && visibleDocuments.length === 0 && createdDocumentChanges.length === 0 ? (
            <li>
              <Viewer document={selectedDoc} isFullscreen={true} />
            </li>
          ) : null}
          {visibleDocuments.map((doc) => {
            const src = getSource(doc);
            const isActive = selectedDoc?.id === doc.id;
            const hasQueuedUpdate = updatedDocumentMap.has(doc.id);
            return (
              <li key={doc.id}>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => onSelectDoc(doc)}
                    aria-pressed={isActive}
                    aria-label={doc.title || `Документ ${doc.id}`}
                    className={`relative block overflow-hidden rounded-xl border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-y-first ${isActive
                      ? "border-y-first ring-2 ring-y-first/60"
                      : "border-y-hover/30 hover:border-y-hover/60"
                      }`}
                  >
                    {src ? (
                      isPdf(doc) ? (
                        <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-b-second text-y-first sm:h-24 sm:w-24">
                          <FileText className={THUMBNAIL_DOC_ICON_CLASS} />
                        </div>
                      ) : (
                        <StorageImage
                          src={src}
                          alt=""
                          variant="thumbnail"
                        />
                      )
                    ) : (
                      <DocumentEmptyState variant="thumbnail" />
                    )}
                    {hasQueuedUpdate ? (
                      <span className="absolute top-1 left-1 rounded bg-b-first/80 px-1.5 py-0.5 text-[10px] text-y-first">
                        изменен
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
                        onOpenEditDoc(doc);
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
                        onQueueRemoveExistingDoc(doc.id);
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
                        <FileText className={THUMBNAIL_DOC_ICON_CLASS} />
                      </div>
                    )}
                    <span className="absolute bottom-1 right-1 rounded bg-b-first/80 px-1.5 py-0.5 text-[10px] text-y-first">
                      новый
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
                      onClick={() => onRemoveQueuedDoc(queued.clientId)}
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

      {showEnlargedPreview ? (
        <p className="mt-2 text-sm font-medium text-y-first text-center uppercase tracking-wider">
          {selectedDoc?.title}
        </p>
      ) : null}
      <div className="mt-2 [overflow-anchor:none]">
        {showEnlargedPreview ? (
          <button
            type="button"
            onClick={onOpenFullscreen}
            className="group relative flex w-full justify-center overflow-hidden rounded-2xl border border-y-hover/30 bg-b-second/50 text-left outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-y-first"
            aria-label="Открыть документ на весь экран"
          >
            {selectedIsPdf ? (
              fullscreenOpen ? (
                <div className="h-112 w-full rounded-xl bg-b-second/70" aria-hidden />
              ) : (
                <iframe
                  src={selectedSrc}
                  title={selectedDoc?.title || "PDF документ"}
                  tabIndex={-1}
                  className="h-112 w-full rounded-xl pointer-events-none"
                />
              )
            ) : selectedSrc ? (
              <StorageImage
                src={selectedSrc}
                alt={selectedDoc?.title ?? ""}
                imageClassName={ENLARGED_PREVIEW_IMAGE_CLASS}
                emptyClassName={ENLARGED_PREVIEW_EMPTY_CLASS}
              />
            ) : (
              <DocumentEmptyState className={ENLARGED_PREVIEW_EMPTY_CLASS} />
            )}
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/20 group-focus-visible:bg-black/25">
              <span className="rounded-full bg-b-first/90 px-3 py-1.5 text-[10px] font-medium text-y-first opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                На весь экран
              </span>
            </span>
          </button>
        ) : null}
      </div>

      {fullscreenOpen && showEnlargedPreview && selectedSrc ? (
        <DocumentFullscreenViewer
          src={selectedSrc}
          alt={selectedDoc?.title ?? ""}
          hasPrev={hasPrevDoc}
          hasNext={hasNextDoc}
          onPrev={onPrevDoc}
          onNext={onNextDoc}
          onClose={onCloseFullscreen}
        />
      ) : null}

      {canShare ? (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={onOpenShare}
            className="inline-flex items-center gap-2 rounded-full border border-y-hover/40 px-6 py-2 text-sm font-semibold text-y-first transition-colors hover:bg-y-hover hover:text-b-first focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-y-first"
          >
            <Share2 className="size-4" aria-hidden />
            Поделиться
          </button>
        </div>
      ) : null}
    </section>
  );
};

export default ServiceDocumentsPanel;
