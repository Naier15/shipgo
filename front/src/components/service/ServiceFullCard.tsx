"use client";

import { useCallback, useEffect, useState } from "react";
import type { Document } from "@/dto/document";
import type { Service } from "@/dto/document";
import { useCategories } from "@/hooks/useCategories";
import { useDocumentQueueViewModel } from "@/hooks/useDocumentQueueViewModel";
import { useServiceSaveFlow } from "@/hooks/useServiceSaveFlow";
import { useAuthSession } from "@/hooks/useAuthSession";
import AddDocumentModal from "@/components/document/AddDocumentModal";
import EditDocumentModal from "@/components/service/EditDocumentModal";
import ServiceHeader from "@/components/service/ServiceHeader";
import ServiceDocumentsPanel from "@/components/service/ServiceDocumentsPanel";
import ServiceShareModal from "@/components/service/ServiceShareModal";
import ServiceCategoryModal from "@/components/service/ServiceCategoryModal";
import { ServiceSaveOverlays } from "@/components/service/ServiceSaveOverlays";
import { NEW_SUPPLIER_OPTION_ID } from "@/components/service/SupplierPicker";
import type { SupplierFieldKey, SupplierFieldValues } from "@/lib/supplierFields";
import { buildSupplierFieldValues, normalizeSupplierVisibles } from "@/lib/supplierFields";
import { useServiceEditorStore } from "@/store/serviceEditorStore";
import { waitForFieldCommit } from "@/lib/flushActiveField";
import { createClientId } from "@/lib/clientId";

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
  const buildSupplierFieldValuesFromService = (source: Service["supplier"]): SupplierFieldValues =>
    buildSupplierFieldValues(source);

  const { isAdmin } = useAuthSession();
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
  const [supplierRecordId, setSupplierRecordId] = useState(() =>
    isNewService ? NEW_SUPPLIER_OPTION_ID : service.supplier.id,
  );
  const [supplierValues, setSupplierValues] = useState<SupplierFieldValues>(() =>
    buildSupplierFieldValuesFromService(service.supplier),
  );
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
    if (isNewService && isAdmin) {
      setSupplierRecordId(NEW_SUPPLIER_OPTION_ID);
      setSupplierValues({
        title: "",
        inn: "",
        kpp: "",
        orgn: "",
        bank_name: "",
        bank_account: "",
        bik: "",
        corr_account: "",
        address: "",
        phone: "",
        director: "",
        license: "",
        comment: "",
      });
      setVisibleSupplierFields([]);
      return;
    }
    setSupplierRecordId(service.supplier.id);
    setSupplierValues(buildSupplierFieldValuesFromService(service.supplier));
    setVisibleSupplierFields(normalizeSupplierVisibles(service.supplier.visibles));
  }, [isAdmin, isNewService, service.id, service.supplier]);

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
      isAdmin,
      serviceId: service.id,
      title,
      description,
      categoryId: category.id,
      documentChanges,
      supplierRecordId,
      supplierSnapshot: supplierValues,
      supplierVisibleKeys: visibleSupplierFields,
    });
  }, [
    category.id,
    description,
    documentChanges,
    isAdmin,
    isEdited,
    isNewService,
    saveChanges,
    service.id,
    supplierRecordId,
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
        serviceId={service.id}
        isEdited={isEdited}
        isAdmin={isAdmin}
        isNewService={isNewService}
        category={category}
        title={title}
        description={description}
        supplierRecordId={supplierRecordId}
        supplierValues={supplierValues}
        visibleSupplierFields={visibleSupplierFields}
        userAccountPhone={userAccountPhone}
        onCategoryClick={() => isEdited && setCategoryModalOpen(true)}
        onTitleApply={(nextValue) => {
          setTitle((previous) => nextValue.trim() || previous);
        }}
        onDescriptionApply={setDescription}
        onSupplierApply={({ values, visibleFields, createdSupplierId }) => {
          setSupplierValues(values);
          setVisibleSupplierFields(visibleFields);
          if (createdSupplierId) {
            setSupplierRecordId(createdSupplierId);
          }
        }}
        onSupplierRecordChange={({ supplierRecordId: nextId, values, visibleFields }) => {
          setSupplierRecordId(nextId);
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
      <ServiceSaveOverlays
        saveNotice={saveNotice}
        createError={createError}
        isCreatingService={isCreatingService}
      />
    </article>
  );
};

export default ServiceFullCard;
