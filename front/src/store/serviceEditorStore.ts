import { create } from "zustand";

export type DocumentDeleteChange = {
  kind: "delete";
  documentId: number;
};

export type DocumentCreateChange = {
  kind: "create";
  clientId: string;
  title: string;
  file: File;
  primary: boolean;
};

export type DocumentUpdateChange = {
  kind: "update";
  documentId: number;
  title: string;
  primary: boolean;
};

export type DocumentChangeQueueItem =
  | DocumentDeleteChange
  | DocumentCreateChange
  | DocumentUpdateChange;

export type ServiceEditorMode = "view" | "edit" | "create";

type ServiceEditorState = {
  mode: ServiceEditorMode;
  canEdit: boolean;
  isEditMode: boolean;
  saveRequestId: number;
  isSaving: boolean;
  saveStatus: string;
  saveResultId: number;
  lastSaveSuccess: boolean;
  documentChanges: DocumentChangeQueueItem[];
  setMode: (mode: ServiceEditorMode) => void;
  setCanEdit: (canEdit: boolean) => void;
  setEditMode: (enabled: boolean) => void;
  toggleEditMode: () => void;
  requestSave: () => void;
  completeSave: (result: { success: boolean; message: string }) => void;
  clearSaveStatus: () => void;
  queueDocumentCreate: (change: Omit<DocumentCreateChange, "kind">) => void;
  updateDocumentCreate: (clientId: string, patch: Partial<Pick<DocumentCreateChange, "title" | "primary">>) => void;
  removeDocumentCreate: (clientId: string) => void;
  queueDocumentDelete: (documentId: number) => void;
  queueDocumentUpdate: (change: Omit<DocumentUpdateChange, "kind">) => void;
  clearDocumentUpdate: (documentId: number) => void;
  resetDocumentChanges: () => void;
  resetServiceEditorState: () => void;
};

const initialState = {
  mode: "view" as ServiceEditorMode,
  canEdit: false,
  isEditMode: false,
  saveRequestId: 0,
  isSaving: false,
  saveStatus: "",
  saveResultId: 0,
  lastSaveSuccess: false,
  documentChanges: [] as DocumentChangeQueueItem[],
};

export const useServiceEditorStore = create<ServiceEditorState>((set) => ({
  ...initialState,
  setMode: (mode) => set((state) => ({
    mode,
    isEditMode: mode !== "view",
    canEdit: mode === "create" ? true : state.canEdit,
  })),
  setCanEdit: (canEdit) => set((state) => ({
    canEdit,
    mode: canEdit
      ? state.mode
      : (state.mode === "create" || state.mode === "edit" ? "view" : state.mode),
    isEditMode: canEdit ? state.isEditMode : false,
  })),
  setEditMode: (enabled) => set((state) => ({
    mode: state.canEdit
      ? (enabled ? (state.mode === "create" ? "create" : "edit") : "view")
      : "view",
    isEditMode: state.canEdit ? enabled : false,
  })),
  toggleEditMode: () => set((state) => ({
    mode: state.canEdit
      ? (state.mode === "create" ? "create" : (state.mode === "edit" ? "view" : "edit"))
      : "view",
    isEditMode: state.canEdit
      ? (state.mode === "create" ? true : state.mode !== "edit")
      : false,
  })),
  requestSave: () => set((state) => ({
    isSaving: true,
    saveStatus: "",
    saveRequestId: state.saveRequestId + 1,
  })),
  completeSave: ({ success, message }) => set((state) => ({
    isSaving: false,
    saveStatus: message,
    lastSaveSuccess: success,
    saveResultId: state.saveResultId + 1,
  })),
  clearSaveStatus: () => set({ saveStatus: "" }),
  queueDocumentCreate: (change) => set((state) => ({
    documentChanges: [
      ...state.documentChanges.map((queuedChange) => {
        if (change.primary && queuedChange.kind === "create") {
          return { ...queuedChange, primary: false };
        }
        return queuedChange;
      }),
      {
        kind: "create",
        ...change,
      },
    ],
  })),
  updateDocumentCreate: (clientId, patch) => set((state) => ({
    documentChanges: state.documentChanges.map((change) => {
      if (change.kind !== "create") {
        return change;
      }
      if (patch.primary && change.clientId !== clientId) {
        return { ...change, primary: false };
      }
      if (change.clientId !== clientId) {
        return change;
      }
      return {
        ...change,
        ...patch,
      };
    }),
  })),
  removeDocumentCreate: (clientId) => set((state) => ({
    documentChanges: state.documentChanges.filter((change) => (
      !(change.kind === "create" && change.clientId === clientId)
    )),
  })),
  queueDocumentDelete: (documentId) => set((state) => {
    const withoutUpdate = state.documentChanges.filter((change) => (
      !(change.kind === "update" && change.documentId === documentId)
    ));
    const hasDelete = withoutUpdate.some((change) => (
      change.kind === "delete" && change.documentId === documentId
    ));
    return {
      documentChanges: hasDelete
        ? withoutUpdate
        : [...withoutUpdate, { kind: "delete", documentId }],
    };
  }),
  queueDocumentUpdate: (change) => set((state) => {
    const isDeleted = state.documentChanges.some((queuedChange) => (
      queuedChange.kind === "delete" && queuedChange.documentId === change.documentId
    ));
    if (isDeleted) {
      return state;
    }
    return {
      documentChanges: [
        ...state.documentChanges.filter((queuedChange) => (
          !(queuedChange.kind === "update" && queuedChange.documentId === change.documentId)
        )),
        {
          kind: "update",
          ...change,
        },
      ],
    };
  }),
  clearDocumentUpdate: (documentId) => set((state) => ({
    documentChanges: state.documentChanges.filter((change) => (
      !(change.kind === "update" && change.documentId === documentId)
    )),
  })),
  resetDocumentChanges: () => set({ documentChanges: [] }),
  resetServiceEditorState: () => set(initialState),
}));
