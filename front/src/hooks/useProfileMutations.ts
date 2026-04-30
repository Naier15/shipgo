"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/apiClient";

type ChangePasswordArgs = {
  accessToken: string;
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
};

type ArchiveServiceArgs = {
  accessToken: string;
  serviceId: number;
};

export function useChangePasswordMutation() {
  return useMutation({
    retry: 5,
    mutationFn: async ({
      accessToken,
      currentPassword,
      newPassword,
      confirmNewPassword,
    }: ChangePasswordArgs) => {
      await apiRequest("/v1/users/password", {
        method: "PUT",
        accessToken,
        body: {
          current_password: currentPassword,
          new_password: newPassword,
          new_password_confirm: confirmNewPassword,
        },
      });
    },
  });
}

export function useArchiveServiceMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    retry: 5,
    mutationFn: async ({ accessToken, serviceId }: ArchiveServiceArgs) => {
      await apiRequest(`/v1/services/${serviceId}/archive`, {
        method: "POST",
        accessToken,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["services"] });
    },
  });
}
