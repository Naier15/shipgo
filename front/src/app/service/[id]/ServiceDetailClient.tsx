"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { CheckCheck, CircleChevronLeft, Save } from "lucide-react";
import Navbar from "@/components/Navbar";
import ServiceFullCard from "@/components/ServiceFullCard";
import type { Service } from "@/components/ServiceSection";
import { apiUrl } from "@/lib/api";
import { decodeJwtPayload } from "@/lib/authTokens";
import Link from "next/link";
import { Button } from "@/ui/button";
import { useServiceEditorStore } from "@/store/serviceEditorStore";

const NEW_SERVICE_PLACEHOLDER: Service = {
  id: 0,
  title: "",
  description: "",
  supplier: {
    id: 0,
    title: "",
    inn: 0,
    phone: "",
    created_by_user_id: 0,
  },
  category: {
    id: 0,
    title: "Выберите категорию",
  },
  documents: [],
};

export default function ServiceDetailClient() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const id = params.id as string;
  const isNewService = id === "0";
  const contentRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [backHref, setBackHref] = useState("/");
  const canEdit = useServiceEditorStore((state) => state.canEdit);
  const mode = useServiceEditorStore((state) => state.mode);
  const isEditMode = useServiceEditorStore((state) => state.isEditMode);
  const setCanEdit = useServiceEditorStore((state) => state.setCanEdit);
  const setMode = useServiceEditorStore((state) => state.setMode);
  const toggleEditMode = useServiceEditorStore((state) => state.toggleEditMode);
  const requestSave = useServiceEditorStore((state) => state.requestSave);
  const isSaving = useServiceEditorStore((state) => state.isSaving);
  const saveStatus = useServiceEditorStore((state) => state.saveStatus);
  const saveResultId = useServiceEditorStore((state) => state.saveResultId);
  const lastSaveSuccess = useServiceEditorStore((state) => state.lastSaveSuccess);
  const clearSaveStatus = useServiceEditorStore((state) => state.clearSaveStatus);
  const resetServiceEditorState = useServiceEditorStore((state) => state.resetServiceEditorState);

  useEffect(() => {
    console.log("[ServiceDetailClient] route state", { id, isNewService });
  }, [id, isNewService]);

  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const onScroll = () => setIsScrolled(el.scrollTop > 10);
    el.addEventListener("scroll", onScroll);
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prev = {
      htmlOverflow: html.style.overflow,
      bodyOverflow: body.style.overflow,
      htmlOverscroll: html.style.overscrollBehavior,
      bodyOverscroll: body.style.overscrollBehavior,
    };

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overscrollBehavior = "none";

    return () => {
      html.style.overflow = prev.htmlOverflow;
      body.style.overflow = prev.bodyOverflow;
      html.style.overscrollBehavior = prev.htmlOverscroll;
      body.style.overscrollBehavior = prev.bodyOverscroll;
    };
  }, []);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["service", id],
    queryFn: async () => {
      const res = await fetch(apiUrl(`/v1/services/${id}`));
      if (!res.ok) throw new Error("Не удалось загрузить услугу");
      return res.json() as Promise<Service>;
    },
    enabled: Boolean(Number(id)) && !isNewService,
  });

  const { data: categories } = useQuery({
    queryKey: ["categories", "new-service"],
    queryFn: async () => {
      const res = await fetch(apiUrl("/v1/categories"));
      if (!res.ok) return [] as Array<{ id: number; title: string }>;
      return (await res.json()) as Array<{ id: number; title: string }>;
    },
    enabled: isNewService,
  });

  useEffect(() => {
    if (isNewService) {
      setCanEdit(true);
      return;
    }
    const accessToken = localStorage.getItem("access_token");
    if (!accessToken || !data) {
      setCanEdit(false);
      return;
    }

    const payload = decodeJwtPayload(accessToken);
    const tokenUserId = Number(payload?.sub);
    if (!Number.isInteger(tokenUserId) || tokenUserId <= 0) {
      setCanEdit(false);
      return;
    }

    const ownerUserId = data.supplier.created_by_user_id;
    const belongsToCurrentUser = ownerUserId != null
      ? ownerUserId === tokenUserId
      : data.supplier.id === tokenUserId;
    setCanEdit(belongsToCurrentUser);
  }, [data, isNewService, setCanEdit]);

  useEffect(() => {
    if (isNewService) {
      setBackHref("/profile");
      return;
    }
    const previousPath = sessionStorage.getItem("previousPath");
    if (previousPath === "/" || previousPath === "/profile") {
      setBackHref(previousPath);
      return;
    }
    setBackHref(canEdit ? "/profile" : "/");
  }, [canEdit, isNewService]);

  useEffect(() => {
    if (isNewService) {
      setMode("create");
      return;
    }
    if (canEdit && searchParams.get("edit") === "1") {
      setMode("edit");
      return;
    }
    setMode("view");
  }, [canEdit, searchParams, setMode, isNewService]);

  useEffect(() => {
    if (saveStatus !== "Изменения сохранены") {
      return;
    }
    const timeoutId = window.setTimeout(() => {
      clearSaveStatus();
    }, 5000);
    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [saveStatus, clearSaveStatus]);

  useEffect(() => {
    if (saveResultId === 0 || !lastSaveSuccess) return;
    void refetch();
  }, [saveResultId, lastSaveSuccess, refetch]);

  useEffect(() => () => {
    resetServiceEditorState();
  }, [resetServiceEditorState]);

  const serviceToRender = isNewService
    ? {
      ...NEW_SERVICE_PLACEHOLDER,
      category: categories?.[0] ?? NEW_SERVICE_PLACEHOLDER.category,
    }
    : data;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <Navbar
        isScrolled={isScrolled}
        onLogoClick={() => router.push("/")}
      />
      <div className="flex min-h-0 flex-1 overflow-x-hidden bg-b-second">
        <div
          ref={contentRef}
          className="relative min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch]"
        >
          <div className="md:sticky top-0 z-30 shrink-0 bg-transparent p-2">
            <div className="relative flex items-center justify-between">
              <Link href={backHref}>
                <Button variant="ghost" size="lg" className="text-y-first hover:text-y-hover">
                  <CircleChevronLeft className="" />
                  <span>{backHref === "/profile" ? "Назад" : "Все услуги"}</span>
                </Button>
              </Link>
              {canEdit ? (
                <div className="absolute left-1/2 -translate-x-1/2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="lg"
                    onClick={toggleEditMode}
                    className={`cursor-pointer glass-card rounded-full px-5 backdrop-blur-md ${
                      isEditMode ? "text-y-first hover:text-y-hover" : "text-w-second hover:text-w-first"
                    }`}
                  >
                    {mode === "view" ? "Редактирование выключено" : "Редактирование включено"}
                  </Button>
                </div>
              ) : null}
              {canEdit && isEditMode ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  onClick={requestSave}
                  disabled={isSaving}
                  className={saveStatus === "Изменения сохранены" ? "text-green-500 hover:text-green-300" : "text-y-first hover:text-y-hover"}
                >
                  {saveStatus === "Изменения сохранены" ? (
                    <CheckCheck className="h-4 w-4" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {saveStatus === "Изменения сохранены" ? "Изменения сохранены" : "Сохранить"}
                </Button>
              ) : null}
            </div>
          </div>
          <div
            className="container mx-auto max-w-3xl px-4"
            data-is-edited={isEditMode ? "true" : "false"}
          >
            {!isNewService && isLoading && <p className="text-w-second">Загрузка…</p>}
            {!isNewService && error && (
              <p className="text-red-400">
                {error instanceof Error ? error.message : "Ошибка загрузки"}
              </p>
            )}
            {serviceToRender ? (
              <ServiceFullCard
                service={serviceToRender}
                isNewService={isNewService}
                onServiceCreated={(createdServiceId) => {
                  router.replace(`/service/${createdServiceId}?edit=1`);
                }}
              />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
