"use client";

import { useEffect, useMemo, useState } from "react";
import Navbar from "@/components/Navbar";
import { motion } from "framer-motion";
import { useInView } from "react-intersection-observer";
import { User, Package, Settings, LogOut, LockKeyhole } from "lucide-react";
import { useRouter } from "next/navigation";
import { apiUrl } from "@/lib/api";
import { logoutSession } from "@/lib/authTokens";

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
  category: {
    title: string;
  };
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
                <div className="flex items-center justify-center gap-3 mb-6">
                  <Package className="w-5 h-5 text-y-first" />
                  <h3 className="text-lg text-y-first font-semibold">Мои услуги</h3>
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
                      <div
                        key={service.id}
                        className="h-28 bg-w-first/6 cursor-pointer glass-card p-6 hover-scale hover:border border-y-first rounded-2xl transition-all duration-200 hover:scale-105 hover:shadow-[0_0_8px_#FFEA70] hover:bg-b-first"
                      >
                        <p className="font-medium">{service.title}</p>
                        <p className="text-sm text-slate-500">
                          {service.category?.title ?? "Без категории"}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default ProfilePage;
