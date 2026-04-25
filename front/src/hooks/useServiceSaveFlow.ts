"use client";

import { useCallback, useEffect, useState } from "react";
import { apiJson, toApiError } from "@/lib/apiClient";
import { decodeJwtPayload } from "@/lib/authTokens";
import { saveServiceDocumentChanges } from "@/lib/documentChanges";
import type { DocumentChangeQueueItem } from "@/store/serviceEditorStore";

type SaveResult = {
  success: boolean;
  message: string;
};

type SaveChangesArgs = {
  isEdited: boolean;
  isNewService: boolean;
  serviceId: number;
  title: string;
  description: string;
  categoryId: number;
  documentChanges: DocumentChangeQueueItem[];
};

type UseServiceSaveFlowOptions = {
  onCompleteSave: (result: SaveResult) => void;
  onResetDocumentChanges: () => void;
  onServiceCreated?: (serviceId: number) => void;
};

export function useServiceSaveFlow({
  onCompleteSave,
  onResetDocumentChanges,
  onServiceCreated,
}: UseServiceSaveFlowOptions) {
  const [isPersisting, setIsPersisting] = useState(false);
  const [isCreatingService, setIsCreatingService] = useState(false);
  const [createError, setCreateError] = useState("");

  useEffect(() => {
    if (!createError) return;
    const timeoutId = window.setTimeout(() => setCreateError(""), 6000);
    return () => window.clearTimeout(timeoutId);
  }, [createError]);

  const saveChanges = useCallback(async ({
    isEdited,
    isNewService,
    serviceId,
    title,
    description,
    categoryId,
    documentChanges,
  }: SaveChangesArgs) => {
    if (!isEdited || isPersisting) return;

    setCreateError("");
    setIsPersisting(true);
    const accessToken = localStorage.getItem("access_token");

    try {
      if (isNewService) {
        const supplierId = Number(decodeJwtPayload(accessToken ?? "")?.sub);
        if (!Number.isInteger(supplierId) || supplierId <= 0 || categoryId <= 0) {
          setCreateError("Произошла ошибка");
          onCompleteSave({ success: false, message: "Произошла ошибка" });
          return;
        }

        setIsCreatingService(true);
        const createdServiceId = await apiJson<number>("/v1/services", {
          method: "POST",
          accessToken,
          body: {
            title: title.trim() || "Новая услуга",
            description,
            supplier_id: supplierId,
            category_id: categoryId,
          },
        });
        const result = await saveServiceDocumentChanges({
          serviceId: createdServiceId,
          title,
          description,
          categoryId,
          documentChanges,
          accessToken,
        });

        if (result.success) {
          onResetDocumentChanges();
          onServiceCreated?.(createdServiceId);
        } else {
          console.error("[useServiceSaveFlow] post-create save failed", {
            message: result.message,
          });
          setCreateError(result.message || "Произошла ошибка");
        }

        onCompleteSave(result.success ? result : { success: false, message: "Произошла ошибка" });
        return;
      }

      const result = await saveServiceDocumentChanges({
        serviceId,
        title,
        description,
        categoryId,
        documentChanges,
        accessToken,
      });

      if (result.success) {
        onResetDocumentChanges();
      }
      onCompleteSave(result);
    } catch (error) {
      const apiError = toApiError(error, "Произошла ошибка");
      console.error("[useServiceSaveFlow] create service failed", {
        status: apiError.status,
        message: apiError.detail,
      });
      if (isNewService) {
        setCreateError(apiError.detail || "Произошла ошибка");
        onCompleteSave({ success: false, message: "Произошла ошибка" });
      } else {
        onCompleteSave({ success: false, message: apiError.detail || "Ошибка сети при сохранении" });
      }
    } finally {
      setIsCreatingService(false);
      setIsPersisting(false);
    }
  }, [isPersisting, onCompleteSave, onResetDocumentChanges, onServiceCreated]);

  return {
    isPersisting,
    isCreatingService,
    createError,
    saveChanges,
  };
}
