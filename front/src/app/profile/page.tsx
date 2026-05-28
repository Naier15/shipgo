"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useInView } from "react-intersection-observer";
import { useRouter } from "next/navigation";
import { AppPageShell } from "@/components/header/AppPageShell";
import { ChangePasswordModal } from "@/components/profile/ChangePasswordModal";
import { ConfirmArchiveServiceModal } from "@/components/profile/ConfirmArchiveServiceModal";
import { ProfileServicesSection } from "@/components/profile/ProfileServicesSection";
import { ProfileSidebar } from "@/components/profile/ProfileSidebar";
import { useArchiveServiceMutation, useChangePasswordMutation } from "@/hooks/useProfileMutations";
import { useProfilePageData } from "@/hooks/useProfilePageData";
import { logoutSession } from "@/lib/authTokens";
import { navigateToHomeSearch } from "@/lib/navigation";
import { toApiError } from "@/lib/apiClient";
import type { Service } from "@/dto/document";

const ProfilePage = () => {
  const [ref, inView] = useInView({ triggerOnce: true, threshold: 0.1 });
  const router = useRouter();
  const { profile, services, isServicesLoading, handlePullRefresh } = useProfilePageData();
  const changePasswordMutation = useChangePasswordMutation();
  const archiveServiceMutation = useArchiveServiceMutation();

  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [servicePendingDelete, setServicePendingDelete] = useState<Service | null>(null);

  const fullName = useMemo(() => {
    if (!profile) return "Пользователь не найден";
    const value = [profile.surname, profile.name, profile.middle_name].filter(Boolean).join(" ").trim();
    return value || "Пользователь не найден";
  }, [profile]);

  const email = profile?.email || "example@mail.com";

  const resetPasswordForm = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmNewPassword("");
    setPasswordError("");
  };

  const handleLogout = async () => {
    try {
      await logoutSession();
    } finally {
      router.replace("/");
    }
  };

  const handleChangePassword = async () => {
    setPasswordError("");
    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setPasswordError("Заполните все поля");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError("Новый пароль должен содержать минимум 8 символов");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError("Подтверждение пароля не совпадает");
      return;
    }

    try {
      await changePasswordMutation.mutateAsync({
        currentPassword,
        newPassword,
        confirmNewPassword,
      });
      setIsPasswordModalOpen(false);
      resetPasswordForm();
    } catch (error) {
      const apiError = toApiError(error, "Ошибка сети, попробуйте еще раз");
      setPasswordError(apiError.detail || "Ошибка сети, попробуйте еще раз");
    }
  };

  const handleArchiveService = async () => {
    if (!servicePendingDelete || archiveServiceMutation.isPending) return;
    try {
      await archiveServiceMutation.mutateAsync({ serviceId: servicePendingDelete.id });
      setServicePendingDelete(null);
    } catch {
      // keep modal open so user can retry
    }
  };

  return (
    <>
      <AppPageShell
        onSearchSubmit={(query) => navigateToHomeSearch(router, query)}
        onRefresh={handlePullRefresh}
        pullToRefreshEnabled={!isPasswordModalOpen && servicePendingDelete === null}
      >
        <section className="px-6 pb-10 pt-6">
          <div className="container mx-auto max-w-6xl">
            <motion.div
              ref={ref}
              initial={{ opacity: 0, y: 20 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5 }}
              className="mb-3"
            >
              <h1 className="mb-3 text-3xl font-bold md:text-4xl">Личный кабинет</h1>
              <p className="text-w-second">Управляйте своими услугами и настройками аккаунта</p>
            </motion.div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <ProfileSidebar
                fullName={fullName}
                email={email}
                onChangePassword={() => {
                  resetPasswordForm();
                  setIsPasswordModalOpen(true);
                }}
                onLogout={handleLogout}
              />

              <div className="grid gap-6 border-y-first border-t pt-6 md:col-span-2 md:border-t-0 md:border-l md:pt-0 md:pl-6">
                <ProfileServicesSection
                  services={services}
                  isLoading={isServicesLoading}
                  onCreate={() => router.push("/service/0")}
                  onView={(serviceId) => router.push(`/service/${serviceId}`)}
                  onEdit={(serviceId) => router.push(`/service/${serviceId}?edit=1`)}
                  onDelete={setServicePendingDelete}
                />
              </div>
            </div>
          </div>
        </section>
      </AppPageShell>

      <ChangePasswordModal
        open={isPasswordModalOpen}
        currentPassword={currentPassword}
        newPassword={newPassword}
        confirmNewPassword={confirmNewPassword}
        error={passwordError}
        isPending={changePasswordMutation.isPending}
        onCurrentPasswordChange={setCurrentPassword}
        onNewPasswordChange={setNewPassword}
        onConfirmNewPasswordChange={setConfirmNewPassword}
        onClose={() => {
          setIsPasswordModalOpen(false);
          resetPasswordForm();
        }}
        onSubmit={() => void handleChangePassword()}
      />

      <ConfirmArchiveServiceModal
        open={servicePendingDelete !== null}
        isPending={archiveServiceMutation.isPending}
        onConfirm={() => void handleArchiveService()}
        onClose={() => setServicePendingDelete(null)}
      />
    </>
  );
};

export default ProfilePage;
