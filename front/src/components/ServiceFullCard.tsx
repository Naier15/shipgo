"use client";

import { useCallback, useEffect, useState } from "react";
import type { Document } from "@/dto/document";
import type { Service } from "@/components/ServiceSection";
import Logo from "@/components/Logo";
import { useCategories } from "@/hooks/useCategories";
import { useDocumentQueueViewModel } from "@/hooks/useDocumentQueueViewModel";
import { useServiceSaveFlow } from "@/hooks/useServiceSaveFlow";
import AddDocumentModal from "@/components/AddDocumentModal";
import EditDocumentModal from "@/components/EditDocumentModal";
import ServiceHeader from "@/components/ServiceHeader";
import ServiceDocumentsPanel from "@/components/ServiceDocumentsPanel";
import ServiceShareModal from "@/components/ServiceShareModal";
import ServiceCategoryModal from "@/components/ServiceCategoryModal";
import type { SupplierFieldKey, SupplierFieldValues } from "@/components/supplierFields";
import { normalizeSupplierVisibles } from "@/components/supplierFields";
import { useServiceEditorStore } from "@/store/serviceEditorStore";
import { waitForFieldCommit } from "@/lib/flushActiveField";

function createClientId(): string {
  if (typeof globalThis !== "undefined" && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return `queued-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const ServiceFullCard = (
  {
    service,
    userAccountPhone,
    isNewService = false,
    onServiceCreated,
    onRegisterSaveAction,
    onSaveStateChange,
  }: {
    service: Service;
    /** Телефон аккаунта (GET /v1/users/me) для подстановки в модалке исполнителя */
    userAccountPhone?: string | null;
    isNewService?: boolean;
    onServiceCreated?: (serviceId: number) => void;
    onRegisterSaveAction?: (action: (() => Promise<void>) | null) => void;
    onSaveStateChange?: (state: { isSaving: boolean; status: string; lastSuccess: boolean }) => void;
  },
) => {
  const buildSupplierFieldValues = (source: Service["supplier"]): SupplierFieldValues => ({
    title: String(source.title ?? ""),
    inn: source.inn && String(source.inn) !== "0" ? String(source.inn) : "",
    kpp: String(source.kpp ?? ""),
    orgn: String(source.orgn ?? ""),
    bank_name: String(source.bank_name ?? ""),
    bank_account: String(source.bank_account ?? ""),
    bik: String(source.bik ?? ""),
    corr_account: String(source.corr_account ?? ""),
    address: String(source.address ?? ""),
    phone: String(source.phone ?? ""),
    director: String(source.director ?? ""),
    comment: String(source.comment ?? ""),
  });

  const mode = useServiceEditorStore((state) => state.mode);
  const isEdited = mode !== "view";
  const canEdit = useServiceEditorStore((state) => state.editPermission);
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
  const [saveStatus, setSaveStatus] = useState("");
  const [lastSaveSuccess, setLastSaveSuccess] = useState(false);
  const [supplierValues, setSupplierValues] = useState<SupplierFieldValues>(() => buildSupplierFieldValues(service.supplier));
  const [visibleSupplierFields, setVisibleSupplierFields] = useState<SupplierFieldKey[]>(() =>
    normalizeSupplierVisibles(service.supplier.visibles),
  );
  const {
    isPersisting,
    isCreatingService,
    createError,
    saveNotice,
    saveChanges,
  } = useServiceSaveFlow({
    onCompleteSave: (result) => {
      setSaveStatus(result.message);
      setLastSaveSuccess(result.success);
    },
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

  const {
    createdDocumentChanges,
    updatedDocumentMap,
    visibleDocuments: rawVisibleDocuments,
    applyEditedDocument,
    clearPrimaryFromExistingVisibleDocuments,
  } = useDocumentQueueViewModel({
    service,
    documentChanges,
    updateDocumentCreate,
    queueDocumentUpdate,
    clearDocumentUpdate,
  });
  const visibleDocuments: Document[] = rawVisibleDocuments;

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
    const nextValues = buildSupplierFieldValues(service.supplier);
    setSupplierValues(nextValues);
    setVisibleSupplierFields(normalizeSupplierVisibles(service.supplier.visibles));
  }, [service.id, service.supplier]);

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
        return visibleDocuments.find((doc: Document) => doc.primary) ?? visibleDocuments[0];
      }
      const next = visibleDocuments.find((doc: Document) => doc.id === current.id);
      return next ?? visibleDocuments.find((doc: Document) => doc.primary) ?? visibleDocuments[0];
    });
  }, [visibleDocuments]);

  const selectedDocIndex = visibleDocuments.findIndex((doc: Document) => doc.id === selectedDoc?.id);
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
      clearPrimaryFromExistingVisibleDocuments();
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
    applyEditedDocument(editingDocumentId, editingDocumentTitle, editingDocumentPrimary);
    setEditDocumentModalOpen(false);
  };

  const removeQueuedDocumentFromQueue = (clientId: string) => {
    removeDocumentCreate(clientId);
  };

  const runSave = useCallback(async () => {
    await waitForFieldCommit();
    setSaveStatus("");
    setLastSaveSuccess(false);
    await saveChanges({
      isEdited,
      isNewService,
      serviceId: service.id,
      title,
      description,
      categoryId: category.id,
      documentChanges,
      supplierRecordId: service.supplier.id,
      supplierSnapshot: supplierValues,
      supplierVisibleKeys: visibleSupplierFields,
    });
  }, [
    category.id,
    description,
    documentChanges,
    isEdited,
    isNewService,
    onSaveStateChange,
    saveChanges,
    service.id,
    service.supplier.id,
    supplierValues,
    title,
    visibleSupplierFields,
  ]);

  useEffect(() => {
    onRegisterSaveAction?.(runSave);
    return () => onRegisterSaveAction?.(null);
  }, [onRegisterSaveAction, runSave]);

  useEffect(() => {
    onSaveStateChange?.({
      isSaving: isPersisting,
      status: saveStatus,
      lastSuccess: lastSaveSuccess,
    });
  }, [isPersisting, lastSaveSuccess, onSaveStateChange, saveStatus]);

  return (
    <article className="relative overflow-hidden rounded-3xl border-2 border-y-hover/80 bg-b-first">
      <div className="h-1.5 bg-linear-to-r from-y-first/10 via-y-first to-y-first/10" aria-hidden />

      <ServiceHeader
        isEdited={isEdited}
        category={category}
        title={title}
        description={description}
        supplierValues={supplierValues}
        visibleSupplierFields={visibleSupplierFields}
        userAccountPhone={userAccountPhone}
        onCategoryClick={() => isEdited && setCategoryModalOpen(true)}
        onTitleApply={(nextValue) => {
          setTitle((previous) => nextValue.trim() || previous);
        }}
        onDescriptionApply={setDescription}
        onSupplierApply={({ values, visibleFields }) => {
          setSupplierValues(values);
          setVisibleSupplierFields(visibleFields);
        }}
      />
      <ServiceDocumentsPanel
        isEdited={isEdited}
        canEdit={canEdit}
        canShare={!isNewService}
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
      {saveNotice ? (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-250 flex justify-center px-4">
          <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-y-hover/40 bg-b-first/95 px-6 py-4 shadow-xl backdrop-blur-sm">
            <p className="text-center text-lg font-semibold text-red-400">{saveNotice}</p>
          </div>
        </div>
      ) : null}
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
