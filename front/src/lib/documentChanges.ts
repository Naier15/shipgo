import { apiRequest } from "@/lib/apiClient";
import type { DocumentChangeQueueItem } from "@/store/serviceEditorStore";

type SaveServiceDocumentChangesArgs = {
  serviceId: number;
  title: string;
  description: string;
  categoryId: number;
  documentChanges: DocumentChangeQueueItem[];
  accessToken: string | null;
  supplierId?: number;
};

export async function saveServiceDocumentChanges({
  serviceId,
  title,
  description,
  categoryId,
  documentChanges,
  accessToken,
  supplierId,
}: SaveServiceDocumentChangesArgs): Promise<void> {
  await apiRequest(`/v1/services?service_id=${serviceId}`, {
    method: "PUT",
    accessToken,
    body: {
      title: title.trim(),
      description,
      category_id: categoryId,
      ...(supplierId != null && supplierId > 0 ? { supplier_id: supplierId } : {}),
    },
  });

  const deleteChanges = documentChanges.filter((change) => change.kind === "delete");
  const updateChanges = documentChanges.filter((change) => change.kind === "update");
  const createChanges = documentChanges.filter((change) => change.kind === "create");

  for (const change of deleteChanges) {
    await apiRequest(`/v1/documents/${change.documentId}`, {
      method: "DELETE",
      accessToken,
    });
  }

  for (const change of updateChanges) {
    const formData = new FormData();
    formData.append("title", change.title);
    formData.append("primary", String(change.primary));

    await apiRequest(`/v1/documents/${change.documentId}`, {
      method: "PUT",
      accessToken,
      body: formData,
    });
  }

  for (const change of createChanges) {
    const formData = new FormData();
    formData.append("service_id", String(serviceId));
    formData.append("title", change.title);
    formData.append("primary", String(change.primary));
    formData.append("file", change.file);

    await apiRequest("/v1/documents", {
      method: "POST",
      accessToken,
      body: formData,
    });
  }
}
