"use client";

import { useCallback, useMemo } from "react";
import type { ApiService, ApiDocument } from "@/types/api";
import type {
  DocumentChangeQueueItem,
  DocumentCreateChange,
  DocumentUpdateChange,
} from "@/store/serviceEditorStore";

type UseDocumentQueueViewModelArgs = {
  service: ApiService;
  documentChanges: DocumentChangeQueueItem[];
  updateDocumentCreate: (clientId: string, patch: Partial<Pick<DocumentCreateChange, "title" | "primary">>) => void;
  queueDocumentUpdate: (change: Omit<DocumentUpdateChange, "kind">) => void;
  clearDocumentUpdate: (documentId: number) => void;
};

type ApplyExistingDocumentUpdateArgs = {
  documentId: number;
  title: string;
  primary: boolean;
};

export function useDocumentQueueViewModel({
  service,
  documentChanges,
  updateDocumentCreate,
  queueDocumentUpdate,
  clearDocumentUpdate,
}: UseDocumentQueueViewModelArgs) {
  const createdDocumentChanges = useMemo(
    () => documentChanges.filter((change): change is DocumentCreateChange => change.kind === "create"),
    [documentChanges],
  );

  const deletedDocumentIds = useMemo(
    () => new Set(documentChanges.filter((change) => change.kind === "delete").map((change) => change.documentId)),
    [documentChanges],
  );

  const updatedDocumentMap = useMemo(
    () => new Map(
      documentChanges
        .filter((change): change is DocumentUpdateChange => change.kind === "update")
        .map((change) => [change.documentId, change]),
    ),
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

  const applyExistingDocumentUpdate = useCallback(({
    documentId,
    title,
    primary,
  }: ApplyExistingDocumentUpdateArgs) => {
    const source = service.documents.find((doc) => doc.id === documentId);
    if (!source) return;
    if (title === source.title && primary === source.primary) {
      clearDocumentUpdate(documentId);
      return;
    }
    queueDocumentUpdate({
      documentId,
      title,
      primary,
    });
  }, [service.documents, clearDocumentUpdate, queueDocumentUpdate]);

  const clearPrimaryFromAllOtherDocuments = useCallback((exceptDocumentId?: number) => {
    createdDocumentChanges.forEach((change) => {
      if (!change.primary) return;
      updateDocumentCreate(change.clientId, { primary: false });
    });

    visibleDocuments.forEach((doc) => {
      if (!doc.primary) return;
      if (exceptDocumentId != null && doc.id === exceptDocumentId) return;
      const source = service.documents.find((item) => item.id === doc.id);
      if (!source) return;
      const docTitle = updatedDocumentMap.get(doc.id)?.title ?? source.title;
      applyExistingDocumentUpdate({
        documentId: doc.id,
        title: docTitle,
        primary: false,
      });
    });
  }, [
    createdDocumentChanges,
    updateDocumentCreate,
    visibleDocuments,
    service.documents,
    updatedDocumentMap,
    applyExistingDocumentUpdate,
  ]);

  const applyEditedDocument = useCallback((
    editingDocumentId: number,
    editingDocumentTitle: string,
    editingDocumentPrimary: boolean,
  ) => {
    const original = service.documents.find((doc) => doc.id === editingDocumentId);
    if (!original) return;

    const nextTitle = editingDocumentTitle.trim() || original.title;
    if (editingDocumentPrimary) {
      clearPrimaryFromAllOtherDocuments(editingDocumentId);
    }

    applyExistingDocumentUpdate({
      documentId: editingDocumentId,
      title: nextTitle,
      primary: editingDocumentPrimary,
    });
  }, [service.documents, clearPrimaryFromAllOtherDocuments, applyExistingDocumentUpdate]);

  const clearPrimaryFromExistingVisibleDocuments = useCallback(() => {
    visibleDocuments.forEach((doc) => {
      if (!doc.primary) return;
      const source = service.documents.find((item) => item.id === doc.id);
      if (!source) return;
      const docTitle = updatedDocumentMap.get(doc.id)?.title ?? source.title;
      applyExistingDocumentUpdate({
        documentId: doc.id,
        title: docTitle,
        primary: false,
      });
    });
  }, [visibleDocuments, service.documents, updatedDocumentMap, applyExistingDocumentUpdate]);

  return {
    createdDocumentChanges,
    deletedDocumentIds,
    updatedDocumentMap,
    visibleDocuments,
    applyEditedDocument,
    clearPrimaryFromAllOtherDocuments,
    clearPrimaryFromExistingVisibleDocuments,
  };
}
