"use client";

import { useEffect, useMemo, useState } from "react";
import Navbar from "@/components/Navbar";
import { motion } from "framer-motion";
import { useInView } from "react-intersection-observer";
import { User, Package, Plus, LogOut, LockKeyhole, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { apiUrl } from "@/lib/api";
import { logoutSession } from "@/lib/authTokens";
import ServiceCard from "@/app/profile/ServiceCard";

type UserProfile = {
  id: number;
  surname: string | null;
  name: string;
  middle_name: string | null;
  email: string | null;
};

type ProfileService = {
  id: number;
  title: string;
  description: string | null;
  category: {
    title: string;
  };
  documents: Array<{
    id: number;
    primary: boolean;
    storagePath?: string;
    storage_path?: string;
  }>;
};

type AccessTokenPayload = {
  sub?: string | number;
};

function decodeAccessTokenPayload(token: string): AccessTokenPayload | null {
  const tokenParts = token.split(".");
  if (tokenParts.length < 2) {
    return null;
  }

  try {
    const base64 = tokenParts[1].replace(/-/g, "+").replace(/_/g, "/");
    const normalized = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(normalized)) as AccessTokenPayload;
    return payload;
  } catch {
    return null;
  }
}

const ProfilePage = () => {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [services, setServices] = useState<ProfileService[]>([]);
  const [isServicesLoading, setIsServicesLoading] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [servicePendingDelete, setServicePendingDelete] = useState<ProfileService | null>(null);
  const [isDeletingService, setIsDeletingService] = useState(false);

  useEffect(() => {
    const accessToken = localStorage.getItem("access_token");
    if (!accessToken) {
      router.replace("/sign-in");
      return;
    }

    const payload = decodeAccessTokenPayload(accessToken);
    const subject = payload?.sub;
    const userId = Number(subject);
    if (!Number.isInteger(userId) || userId <= 0) {
      localStorage.removeItem("access_token");
      router.replace("/sign-in");
      return;
    }

    const fetchProfile = async () => {
      try {
        const response = await fetch(apiUrl(`/v1/users/${userId}`), {
          method: "GET",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          credentials: "include",
        });

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("access_token");
            router.replace("/sign-in");
            return;
          }
          return;
        }

        const user = (await response.json()) as UserProfile;
        setProfile(user);
      } catch {
        // Keep static placeholders when profile loading fails.
      }
    };

    const fetchServices = async () => {
      setIsServicesLoading(true);
      try {
        const response = await fetch(apiUrl(`/v1/services?supplier_id=${userId}`), {
          method: "GET"
        });

        if (!response.ok) {
          setServices([]);
          return;
        }

        const list = (await response.json()) as ProfileService[];
        setServices(list);
      } catch {
        setServices([]);
      } finally {
        setIsServicesLoading(false);
      }
    };

    void fetchProfile();
    void fetchServices();
  }, [router]);

  const fullName = useMemo(() => {
    if (!profile) {
      return "Пользователь не найден";
    }
    const value = [profile.surname, profile.name, profile.middle_name]
      .filter(Boolean)
      .join(" ")
      .trim();
    return value || "Пользователь не найден";
  }, [profile]);

  const email = profile?.email || "example@mail.com";

  const handleLogout = async () => {
    await logoutSession();
    router.replace("/");
  };

  const resetPasswordForm = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmNewPassword("");
    setPasswordError("");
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

    const accessToken = localStorage.getItem("access_token");
    if (!accessToken) {
      router.replace("/sign-in");
      return;
    }

    setIsChangingPassword(true);
    try {
      const response = await fetch(apiUrl("/v1/users/password"), {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        credentials: "include",
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
          new_password_confirm: confirmNewPassword,
        }),
      });

      if (response.ok) {
        setIsPasswordModalOpen(false);
        resetPasswordForm();
        return;
      }

      let detail = "Не удалось сменить пароль";
      try {
        const data = (await response.json()) as { detail?: string };
        if (data.detail) {
          detail = data.detail;
        }
      } catch {
        // ignore invalid json body
      }
      setPasswordError(detail);
    } catch {
      setPasswordError("Ошибка сети, попробуйте еще раз");
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleArchiveService = async () => {
    if (!servicePendingDelete || isDeletingService) {
      return;
    }
    const accessToken = localStorage.getItem("access_token");
    if (!accessToken) {
      router.replace("/sign-in");
      return;
    }

    setIsDeletingService(true);
    try {
      const response = await fetch(apiUrl(`/v1/services/${servicePendingDelete.id}/archive`), {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        credentials: "include",
      });
      if (!response.ok) {
        return;
      }
      setServices((previous) => previous.filter((item) => item.id !== servicePendingDelete.id));
      setServicePendingDelete(null);
    } finally {
      setIsDeletingService(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        isScrolled={false}
        onSearchSubmit={(query) => {
          const normalized = query.trim();
          if (normalized) {
            router.push(`/?q=${encodeURIComponent(normalized)}`);
            return;
          }
          router.push("/");
        }}
        onLogoClick={() => {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />

      <section className="pt-10 px-6">
        <div className="container mx-auto max-w-6xl">

          {/* Заголовок */}
          <motion.div
            ref={ref}
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5 }}
            className="mb-3"
          >
            <h1 className="text-3xl md:text-4xl font-bold mb-3">
              Личный кабинет
            </h1>
            <p className="text-w-second">
              Управляйте своими услугами и настройками аккаунта
            </p>
          </motion.div>

          {/* Основная сетка */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

            {/* Левая колонка — профиль */}
            <div className="glass-card p-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-full bg-y-first flex items-center justify-center">
                  <User className="w-8 h-8 text-b-first" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold">{fullName}</h2>
                  <p className="text-sm text-slate-500">
                    {email}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      resetPasswordForm();
                      setIsPasswordModalOpen(true);
                    }}
                    className="w-full text-left mt-3 text-orange-300 flex flex-row items-center cursor-pointer hover:underline"
                  >
                    <LockKeyhole className="w-4 h-4 mr-2 shrink-0" />
                    Сменить пароль
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="w-full text-left mt-1 text-red-500 flex flex-row items-center cursor-pointer hover:underline"
                  >
                    <LogOut className="w-4 h-4 mr-2 shrink-0" />
                    Выйти из аккаунта
                  </button>
                </div>
              </div>
            </div>

            {/* Правая часть */}
            <div className="
              md:col-span-2 
              grid gap-6
              border-t pt-6
              md:border-t-0 md:pt-0
              md:border-l md:pl-6
              border-y-first
            ">

              {/* Мои услуги */}
              <div className="glass-card p-6">
                <div className="flex items-center justify-between gap-3 mb-6">
                  <div />
                  <div className="flex items-center justify-center gap-3">
                    <Package className="w-5 h-5 text-y-first" />
                    <h3 className="text-lg text-y-first font-semibold">Мои услуги</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => router.push("/service/0")}
                    className="cursor-pointer inline-flex items-center justify-center rounded-full border border-y-hover/40 p-2 text-y-first hover:bg-b-second hover:text-y-hover"
                    aria-label="Создать новую услугу"
                  >
                    <Plus className="size-5 stroke-3" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4 p-6 border-t border-y-hover/80 shadow-[0_-30px_30px_-40px_#FFD400] max-h-none overflow-visible md:max-h-[calc(100dvh-20rem)] md:overflow-y-auto">
                  {isServicesLoading ? (
                    <p className="col-span-2 text-center text-sm text-w-second">
                      Загружаем услуги...
                    </p>
                  ) : services.length === 0 ? (
                    <p className="col-span-2 text-center text-sm text-w-second">
                      У вас пока нет услуг
                    </p>
                  ) : (
                    services.map((service) => (
                      <ServiceCard
                        key={service.id}
                        service={service}
                        onView={(serviceId) => router.push(`/service/${serviceId}`)}
                        onEdit={(serviceId) => router.push(`/service/${serviceId}?edit=1`)}
                        onDelete={() => setServicePendingDelete(service)}
                      />
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      {isPasswordModalOpen ? (
        <div
          className="fixed inset-0 z-250 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Смена пароля"
          onClick={() => {
            setIsPasswordModalOpen(false);
            resetPasswordForm();
          }}
        >
          <div
            className="relative w-full max-w-md rounded-2xl border border-y-hover/40 bg-b-first p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                setIsPasswordModalOpen(false);
                resetPasswordForm();
              }}
              className="absolute right-3 top-3 rounded-full p-1 text-w-second transition-colors hover:bg-b-second hover:text-w-first"
              aria-label="Закрыть окно смены пароля"
            >
              <X className="size-5" />
            </button>
            <h3 className="mb-4 text-center text-xl font-semibold text-w-first">Смена пароля</h3>
            <div className="space-y-4">
              <label className="block space-y-2">
                <span className="text-sm text-w-second">Текущий пароль</span>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  className="w-full rounded-md border border-y-hover/40 bg-b-second px-3 py-2 text-w-first outline-none"
                />
              </label>
              <label className="block space-y-2">
                <span className="text-sm text-w-second">Новый пароль</span>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  className="w-full rounded-md border border-y-hover/40 bg-b-second px-3 py-2 text-w-first outline-none"
                />
              </label>
              <label className="block space-y-2">
                <span className="text-sm text-w-second">Подтверждение нового пароля</span>
                <input
                  type="password"
                  value={confirmNewPassword}
                  onChange={(event) => setConfirmNewPassword(event.target.value)}
                  className="w-full rounded-md border border-y-hover/40 bg-b-second px-3 py-2 text-w-first outline-none"
                />
              </label>
              {passwordError ? (
                <p className="text-sm text-red-400">{passwordError}</p>
              ) : null}
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsPasswordModalOpen(false);
                  resetPasswordForm();
                }}
                className="rounded-md border border-y-hover/40 px-4 py-2 text-sm font-medium text-w-first hover:bg-b-second"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={() => void handleChangePassword()}
                disabled={isChangingPassword}
                className="rounded-md border border-y-hover/40 px-4 py-2 text-sm font-medium text-w-first hover:bg-b-second disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isChangingPassword ? "Сохраняем..." : "Сменить пароль"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {servicePendingDelete ? (
        <div
          className="fixed inset-0 z-250 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Подтверждение удаления услуги"
          onClick={() => {
            if (isDeletingService) return;
            setServicePendingDelete(null);
          }}
        >
          <div
            className="relative w-full max-w-md rounded-2xl border border-y-hover/40 bg-b-first p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 className="mb-4 text-center text-xl font-semibold text-w-first">Вы тожно уверены в удалении услуги?</h3>
            <div className="mt-6 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => void handleArchiveService()}
                disabled={isDeletingService}
                className="w-28 rounded-md border border-red-400/50 px-4 py-2 text-sm font-medium text-red-300 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isDeletingService ? "Удаляем..." : "Удалить"}
              </button>
              <button
                type="button"
                onClick={() => setServicePendingDelete(null)}
                disabled={isDeletingService}
                className="w-28 rounded-md border border-y-hover/40 px-4 py-2 text-sm font-medium text-w-first hover:bg-b-second disabled:cursor-not-allowed disabled:opacity-50"
              >
                Назад
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default ProfilePage;
