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
  editPermission: boolean;
  documentChanges: DocumentChangeQueueItem[];
  setMode: (mode: ServiceEditorMode) => void;
  setEditPermission: (enabled: boolean) => void;
  toggleEditMode: () => void;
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
  editPermission: false,
  documentChanges: [] as DocumentChangeQueueItem[],
};

export const useServiceEditorStore = create<ServiceEditorState>((set) => ({
  ...initialState,
  setMode: (mode) => set((state) => ({
    mode: state.editPermission ? mode : "view",
  })),
  setEditPermission: (enabled) => set((state) => ({
    editPermission: enabled,
    mode: enabled ? state.mode : "view",
  })),
  toggleEditMode: () => set((state) => {
    if (!state.editPermission) {
      return state;
    }
    if (state.mode === "create") {
      return state;
    }
    return {
      mode: state.mode === "edit" ? "view" : "edit",
    };
  }),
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
