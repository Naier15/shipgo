"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Document } from "@/dto/document";
import type { ApiService as Service } from "@/types/api";
import Logo from "@/components/Logo";
import { useCategories, type CategoryOption } from "@/hooks/useCategories";
import { useServiceSaveFlow } from "@/hooks/useServiceSaveFlow";
import AddDocumentModal from "@/components/AddDocumentModal";
import EditDocumentModal from "@/components/EditDocumentModal";
import ServiceHeader from "@/components/ServiceHeader";
import ServiceDocumentsPanel from "@/components/ServiceDocumentsPanel";
import ServiceShareModal from "@/components/ServiceShareModal";
import ServiceCategoryModal from "@/components/ServiceCategoryModal";
import { useServiceEditorStore } from "@/store/serviceEditorStore";

function createClientId(): string {
  if (typeof globalThis !== "undefined" && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return `queued-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const ServiceFullCard = (
  {
    service,
    isNewService = false,
    onServiceCreated,
  }: {
    service: Service;
    isNewService?: boolean;
    onServiceCreated?: (serviceId: number) => void;
  },
) => {
  const mode = useServiceEditorStore((state) => state.mode);
  const isEdited = mode !== "view";
  const canEdit = useServiceEditorStore((state) => state.editPermission);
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
  const [queuedDocumentPreviewUrls, setQueuedDocumentPreviewUrls] = useState<string[]>([]);
  const [newDocumentTitle, setNewDocumentTitle] = useState("");
  const [newDocumentFile, setNewDocumentFile] = useState<File | null>(null);
  const [newDocumentPrimary, setNewDocumentPrimary] = useState(false);
  const [hasAutoOpenedCategoryModal, setHasAutoOpenedCategoryModal] = useState(false);
  const lastHandledSaveRequestIdRef = useRef(0);
  const {
    isPersisting,
    isCreatingService,
    createError,
    saveChanges,
  } = useServiceSaveFlow({
    onCompleteSave: completeSave,
    onResetDocumentChanges: resetDocumentChanges,
    onServiceCreated,
  });

  useEffect(() => {
    if (!isNewService || hasAutoOpenedCategoryModal) {
      return;
    }
    setCategoryModalOpen(true);
    setHasAutoOpenedCategoryModal(true);
  }, [isNewService, hasAutoOpenedCategoryModal]);

  const {
    data: categories = [],
    isLoading: isCategoriesLoading,
  } = useCategories();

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
      clientId: createClientId(),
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

  useEffect(() => {
    if (saveRequestId === 0) return;
    if (lastHandledSaveRequestIdRef.current === saveRequestId) return;
    lastHandledSaveRequestIdRef.current = saveRequestId;
    void saveChanges({
      isEdited,
      isNewService,
      serviceId: service.id,
      title,
      description,
      categoryId: category.id,
      documentChanges,
    });
  }, [saveRequestId, saveChanges, isEdited, isNewService, service.id, title, description, category.id, documentChanges]);

  return (
    <article className="relative overflow-hidden rounded-3xl border-2 border-y-hover/80 bg-b-first">
      <div className="h-1.5 bg-linear-to-r from-y-first/10 via-y-first to-y-first/10" aria-hidden />

      <ServiceHeader
        service={service}
        isEdited={isEdited}
        category={category}
        title={title}
        description={description}
        onCategoryClick={() => isEdited && setCategoryModalOpen(true)}
        onTitleApply={(nextValue) => {
          setTitle((previous) => nextValue.trim() || previous);
        }}
        onDescriptionApply={setDescription}
      />
      <ServiceDocumentsPanel
        isEdited={isEdited}
        canEdit={canEdit}
        visibleDocuments={visibleDocuments}
        selectedDoc={selectedDoc}
        updatedDocumentMap={updatedDocumentMap}
        createdDocumentChanges={createdDocumentChanges}
        queuedDocumentPreviewUrls={queuedDocumentPreviewUrls}
        fullscreenOpen={fullscreenOpen}
        onOpenAddModal={() => setAddDocumentModalOpen(true)}
        onSelectDoc={setSelectedDoc}
        onOpenEditDoc={openEditDocumentModal}
        onQueueRemoveExistingDoc={queueExistingDocumentRemoval}
        onRemoveQueuedDoc={removeQueuedDocumentFromQueue}
        onOpenFullscreen={() => setFullscreenOpen(true)}
        onCloseFullscreen={() => setFullscreenOpen(false)}
        hasPrevDoc={hasPrevDoc}
        hasNextDoc={hasNextDoc}
        onPrevDoc={openPrevDoc}
        onNextDoc={openNextDoc}
        onOpenShare={() => setShareModalOpen(true)}
      />

      <ServiceShareModal
        open={shareModalOpen}
        shareUrl={shareUrl}
        onClose={() => setShareModalOpen(false)}
      />
      <ServiceCategoryModal
        open={categoryModalOpen}
        categoryId={category.id}
        categories={categories}
        isLoading={isCategoriesLoading}
        onSelect={(option) => {
          setCategory(option);
          setCategoryModalOpen(false);
        }}
        onClose={() => setCategoryModalOpen(false)}
      />
      <EditDocumentModal
        open={editDocumentModalOpen}
        title={editingDocumentTitle}
        primary={editingDocumentPrimary}
        onTitleChange={setEditingDocumentTitle}
        onPrimaryChange={setEditingDocumentPrimary}
        onApply={applyDocumentUpdateQueue}
        onClose={() => setEditDocumentModalOpen(false)}
      />
      <AddDocumentModal
        open={addDocumentModalOpen}
        title={newDocumentTitle}
        primary={newDocumentPrimary}
        canChoosePrimary={canChoosePrimary}
        onTitleChange={setNewDocumentTitle}
        onFileChange={(file) => {
          setNewDocumentFile(file);
          if (!file) {
            setNewDocumentPrimary(false);
          }
        }}
        onPrimaryChange={setNewDocumentPrimary}
        onSave={queueDocumentForSave}
        onClose={() => {
          setAddDocumentModalOpen(false);
          resetNewDocumentForm();
        }}
        saveDisabled={!newDocumentFile}
      />
      {(isCreatingService || createError) ? (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-250 flex justify-center px-4">
          <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-y-hover/40 bg-b-first/95 p-6 shadow-xl backdrop-blur-sm">
            {createError ? (
              <p className="text-center text-lg font-semibold text-red-400">Произошла ошибка</p>
            ) : (
              <div className="flex flex-col items-center justify-center gap-4">
                <p className="text-center text-lg font-semibold text-w-first">Услуга создается...</p>
                <Logo />
              </div>
            )}
          </div>
        </div>
      ) : null}
    </article>
  );
};

export default ServiceFullCard;
