import { apiUrl } from "@/lib/api";
import type { DocumentChangeQueueItem } from "@/store/serviceEditorStore";

type SaveServiceDocumentChangesArgs = {
  serviceId: number;
  title: string;
  description: string;
  categoryId: number;
  documentChanges: DocumentChangeQueueItem[];
  accessToken: string | null;
};

type SaveResult = {
  success: boolean;
  message: string;
};

export async function saveServiceDocumentChanges({
  serviceId,
  title,
  description,
  categoryId,
  documentChanges,
  accessToken,
}: SaveServiceDocumentChangesArgs): Promise<SaveResult> {
  try {
    const serviceUpdate = await fetch(apiUrl(`/v1/services?service_id=${serviceId}`), {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      credentials: "include",
      body: JSON.stringify({
        title: title.trim(),
        description,
        category_id: categoryId,
      }),
    });
    if (!serviceUpdate.ok) {
      return { success: false, message: "Не удалось сохранить изменения услуги" };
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
        return { success: false, message: "Не удалось удалить документы из очереди" };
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
        return { success: false, message: "Не удалось обновить документы из очереди" };
      }
    }

    for (const change of createChanges) {
      const formData = new FormData();
      formData.append("service_id", String(serviceId));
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
        return { success: false, message: "Не удалось сохранить документы из очереди" };
      }
    }

    return { success: true, message: "Изменения сохранены" };
  } catch {
    return { success: false, message: "Ошибка сети при сохранении" };
  }
}
