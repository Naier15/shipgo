"use client";

import { useCallback, useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { SupplierFieldKey, SupplierFieldValues } from "@/components/supplierFields";
import { supplierToApiBody } from "@/components/supplierFields";
import { apiJson, toApiError } from "@/lib/apiClient";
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
  /** id строки supplier; 0 — взять из GET /v1/suppliers/me */
  supplierRecordId: number;
  supplierSnapshot: SupplierFieldValues;
  supplierVisibleKeys: SupplierFieldKey[];
};

type UseServiceSaveFlowOptions = {
  onCompleteSave: (result: SaveResult) => void;
  onResetDocumentChanges: () => void;
  onServiceCreated?: (serviceId: number) => void;
};

type SaveMutationResult = {
  createdServiceId?: number;
};

export function useServiceSaveFlow({
  onCompleteSave,
  onResetDocumentChanges,
  onServiceCreated,
}: UseServiceSaveFlowOptions) {
  const queryClient = useQueryClient();
  const [isCreatingService, setIsCreatingService] = useState(false);
  const [createError, setCreateError] = useState("");

  useEffect(() => {
    if (!createError) return;
    const timeoutId = window.setTimeout(() => setCreateError(""), 6000);
    return () => window.clearTimeout(timeoutId);
  }, [createError]);

  const saveMutation = useMutation<SaveMutationResult, Error, SaveChangesArgs>({
    retry: 1,
    mutationFn: async ({
      isNewService,
      serviceId,
      title,
      description,
      categoryId,
      documentChanges,
      supplierRecordId,
      supplierSnapshot,
      supplierVisibleKeys,
    }) => {
      const accessToken = localStorage.getItem("access_token");
      if (!accessToken) {
        throw new Error("Произошла ошибка");
      }

      const supplierId =
        supplierRecordId > 0
          ? supplierRecordId
          : (await apiJson<{ id: number }>("/v1/suppliers/me", { method: "GET", accessToken })).id;

      await apiJson<number>(`/v1/suppliers/${supplierId}`, {
        method: "PUT",
        accessToken,
        body: supplierToApiBody(supplierSnapshot, supplierVisibleKeys),
      });

      if (isNewService) {
        if (categoryId <= 0) {
          throw new Error("Произошла ошибка");
        }

        const createdServiceId = await apiJson<number>("/v1/services", {
          method: "POST",
          accessToken,
          body: {
            title: title.trim() || "Новая услуга",
            description,
            category_id: categoryId,
          },
        });
        await saveServiceDocumentChanges({
          serviceId: createdServiceId,
          title,
          description,
          categoryId,
          documentChanges,
          accessToken,
        });
        return { createdServiceId };
      }

      await saveServiceDocumentChanges({
        serviceId,
        title,
        description,
        categoryId,
        documentChanges,
        accessToken,
      });
      return {};
    },
    onSuccess: async (result, variables) => {
      onResetDocumentChanges();
      if (variables.isNewService && result.createdServiceId) {
        onServiceCreated?.(result.createdServiceId);
      }
      onCompleteSave({ success: true, message: "Изменения сохранены" });
      await queryClient.invalidateQueries({ queryKey: ["services"] });
      if (!variables.isNewService) {
        await queryClient.invalidateQueries({ queryKey: ["service", String(variables.serviceId)] });
      }
    },
    onError: (error, variables) => {
      const apiError = toApiError(error, "Произошла ошибка");
      if (variables.isNewService) {
        setCreateError(apiError.detail || "Произошла ошибка");
        onCompleteSave({ success: false, message: "Произошла ошибка" });
      } else {
        onCompleteSave({ success: false, message: apiError.detail || "Ошибка сети при сохранении" });
      }
    },
  });

  const saveChanges = useCallback(async (args: SaveChangesArgs) => {
    if (!args.isEdited || saveMutation.isPending) return;
    setCreateError("");
    setIsCreatingService(args.isNewService);
    try {
      await saveMutation.mutateAsync(args);
    } finally {
      setIsCreatingService(false);
    }
  }, [saveMutation]);

  return {
    isPersisting: saveMutation.isPending,
    isCreatingService,
    createError,
    saveError: saveMutation.error ? toApiError(saveMutation.error).detail : "",
    isSuccess: saveMutation.isSuccess,
    saveChanges,
  };
}
