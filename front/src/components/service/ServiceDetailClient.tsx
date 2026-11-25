"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { CheckCheck, CircleChevronLeft, Pencil, PencilOff, Save } from "lucide-react";
import Navbar from "@/components/header/Navbar";
import ServiceFullCard from "@/components/service/ServiceFullCard";
import { PullToRefresh } from "@/components/header/PullToRefresh";
import type { Service, Supplier, UserProfile } from "@/dto/document";
import { apiJson } from "@/lib/apiClient";
import { useCategories } from "@/hooks/useCategories";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { useScrollContainerRef } from "@/hooks/useScrollContainerRef";
import { useAuthSession } from "@/hooks/useAuthSession";
import { queryKeys } from "@/lib/queryKeys";
import { createWelcomeService, isWelcomeService, WELCOME_SERVICE_SLUG } from "@/lib/welcomeService";
import { Button } from "@/ui/button";
import { useServiceEditorStore } from "@/store/serviceEditorStore";
import { waitForFieldCommit } from "@/lib/flushActiveField";
import { cn } from "@/lib/utils";

const NEW_SERVICE_PLACEHOLDER: Service = {
  id: 0,
  title: "",
  description: "",
  supplier: {
    id: 0,
    title: "",
    inn: 0,
    phone: "",
    user_id: 0,
    comment: "",
    visibles: [],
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
  const queryClient = useQueryClient();
  const id = params.id as string;
  const isWelcomeServicePage = id === WELCOME_SERVICE_SLUG;
  const isNewService = id === "0";
  const { scrollRef: contentRef, isScrolled } = useScrollContainerRef();
  useBodyScrollLock();
  const { userId: authUserId, isAdmin } = useAuthSession();
  const [backHref, setBackHref] = useState("/");
  const [useHistoryBack, setUseHistoryBack] = useState(false);
  const [saveAction, setSaveAction] = useState<(() => Promise<void>) | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const [lastSaveSuccess, setLastSaveSuccess] = useState(false);
  const canEdit = useServiceEditorStore((state) => state.editPermission || state.mode === "create");
  const isEditMode = useServiceEditorStore((state) => state.mode !== "view");
  const setEditPermission = useServiceEditorStore((state) => state.setEditPermission);
  const setMode = useServiceEditorStore((state) => state.setMode);
  const toggleEditMode = useServiceEditorStore((state) => state.toggleEditMode);
  const resetServiceEditorState = useServiceEditorStore((state) => state.resetServiceEditorState);
  const registerSaveAction = useCallback((action: (() => Promise<void>) | null) => {
    setSaveAction(() => action);
  }, []);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: queryKeys.service(id),
    queryFn: () => apiJson<Service>(`/v1/services/${id}`),
    enabled: Boolean(Number(id)) && !isNewService && !isWelcomeServicePage,
  });

  const { data: categories, refetch: refetchCategories } = useCategories();

  const { data: mySupplier } = useQuery({
    queryKey: authUserId !== null ? queryKeys.suppliersMe(authUserId) : ["suppliers", "me", "guest"],
    queryFn: () => apiJson<Supplier>("/v1/suppliers/me"),
    enabled: isNewService && authUserId !== null,
    retry: 1,
  });

  const handlePullRefresh = useCallback(async () => {
    const tasks: Promise<unknown>[] = [];
    await queryClient.resetQueries({ queryKey: queryKeys.categories() });
    tasks.push(refetchCategories());
    if (authUserId !== null) {
      await queryClient.resetQueries({ queryKey: queryKeys.userProfile(authUserId) });
      tasks.push(
        queryClient.fetchQuery({
          queryKey: queryKeys.userProfile(authUserId),
        }),
      );
    }
    if (isNewService && authUserId !== null) {
      await queryClient.resetQueries({ queryKey: queryKeys.suppliersMe(authUserId) });
      tasks.push(
        queryClient.fetchQuery({
          queryKey: queryKeys.suppliersMe(authUserId),
        }),
      );
    }
    if (!isNewService && !isWelcomeServicePage) {
      tasks.push(refetch());
    }
    await Promise.all(tasks);
  }, [authUserId, id, isNewService, isWelcomeServicePage, queryClient, refetch, refetchCategories]);

  useEffect(() => {
    if (isWelcomeServicePage) {
      setEditPermission(false);
      return;
    }
    const accessToken = localStorage.getItem("access_token");
    if (!accessToken) {
      if (!isNewService) {
        setEditPermission(false);
      }
      return;
    }
    if (authUserId === null) {
      if (!isNewService) {
        setEditPermission(false);
      }
      return;
    }

    if (isNewService) {
      setEditPermission(true);
      return;
    }
    if (!data) {
      setEditPermission(false);
      return;
    }

    const ownerUserId = data.supplier.user_id;
    const belongsToCurrentUser = ownerUserId != null
      ? ownerUserId === authUserId
      : data.supplier.id === authUserId;
    setEditPermission(isAdmin || belongsToCurrentUser);
  }, [authUserId, data, isAdmin, isNewService, isWelcomeServicePage, setEditPermission]);

  const { data: accountProfile } = useQuery({
    queryKey: authUserId !== null ? queryKeys.userProfile(authUserId) : ["user-profile", "guest"],
    queryFn: () => apiJson<UserProfile>(`/v1/users/${authUserId!}`, { method: "GET" }),
    enabled: authUserId != null,
    retry: 1,
  });

  useEffect(() => {
    if (isWelcomeServicePage) {
      setBackHref("/");
      setUseHistoryBack(false);
      return;
    }
    if (isNewService) {
      setBackHref("/profile");
      setUseHistoryBack(false);
      return;
    }
    const previousPath = sessionStorage.getItem("previousPath");
    if (previousPath === "/") {
      setBackHref("/");
      setUseHistoryBack(true);
      return;
    }
    if (previousPath === "/profile") {
      setBackHref("/profile");
      setUseHistoryBack(false);
      return;
    }
    setBackHref(canEdit ? "/profile" : "/");
    setUseHistoryBack(false);
  }, [canEdit, isNewService, isWelcomeServicePage]);

  useEffect(() => {
    if (isWelcomeServicePage) {
      setMode("view");
      return;
    }
    if (isNewService) {
      setMode("create");
      return;
    }
    if (canEdit && searchParams.get("edit") === "1") {
      setMode("edit");
      return;
    }
    setMode("view");
  }, [canEdit, searchParams, setMode, isNewService, isWelcomeServicePage]);

  useEffect(() => {
    if (saveStatus !== "Сохранено") {
      return;
    }
    const timeoutId = window.setTimeout(() => {
      setSaveStatus("");
    }, 5000);
    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [saveStatus]);

  useEffect(() => {
    if (!lastSaveSuccess || isSaving) return;
    void refetch();
  }, [isSaving, lastSaveSuccess, refetch]);

  useEffect(() => () => {
    resetServiceEditorState();
  }, [resetServiceEditorState]);

  const serviceToRender = isWelcomeServicePage
    ? createWelcomeService()
    : isNewService
    ? {
      ...NEW_SERVICE_PLACEHOLDER,
      category: categories?.[0] ?? NEW_SERVICE_PLACEHOLDER.category,
      supplier: mySupplier ?? NEW_SERVICE_PLACEHOLDER.supplier,
    }
    : data;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <Navbar
        isScrolled={isScrolled}
        onLogoClick={() => router.push("/")}
      />
      <div className="flex min-h-0 flex-1 overflow-x-hidden bg-b-second">
        <PullToRefresh
          scrollRef={contentRef}
          onRefresh={handlePullRefresh}
          className="min-h-0 flex-1"
        >
          <div
            className={cn(
              "top-0 z-30 mx-5 mt-2 shrink-0 rounded-2xl border-0 lg:sticky",
              canEdit && "sticky backdrop-blur-md",
            )}
          >
            <div className="relative flex items-center justify-between">
              <Button
                type="button"
                variant="ghost"
                size="lg"
                className="text-y-first hover:text-y-hover"
                onClick={() => {
                  if (useHistoryBack && window.history.length > 1) {
                    router.back();
                    return;
                  }
                  router.push(backHref);
                }}
              >
                <CircleChevronLeft className="" />
                <span>{backHref === "/profile" ? "Назад" : "Все услуги"}</span>
              </Button>
              {canEdit ? (
                <div className="absolute left-1/2 flex -translate-x-1/2 items-center gap-2">
                  <span
                    className={cn(
                      "hidden text-sm whitespace-nowrap select-none lg:inline",
                      isEditMode ? "text-y-first" : "text-w-second",
                    )}
                  >
                    Редактирование
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isEditMode}
                    aria-label={
                      isEditMode ? "Редактирование включено" : "Редактирование выключено"
                    }
                    onClick={toggleEditMode}
                    className={cn(
                      "relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-y-first/50 focus-visible:ring-offset-2 focus-visible:ring-offset-b-second",
                      isEditMode
                        ? "border-y-first bg-y-first"
                        : "border-w-second/40 bg-b-first",
                    )}
                  >
                    <span
                      className={cn(
                        "pointer-events-none absolute top-0.5 left-0.5 flex size-5 items-center justify-center rounded-full shadow-sm transition-transform",
                        isEditMode
                          ? "translate-x-5 bg-b-first"
                          : "translate-x-0 bg-w-second",
                      )}
                    >
                      {isEditMode ? (
                        <Pencil className="size-3 text-y-first" strokeWidth={2.5} />
                      ) : (
                        <PencilOff className="size-3 text-b-first" strokeWidth={2.5} />
                      )}
                    </span>
                  </button>
                </div>
              ) : null}
              {canEdit && isEditMode ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                    onClick={() => {
                      if (!saveAction) return;
                      void (async () => {
                        await waitForFieldCommit();
                        await saveAction();
                      })();
                    }}
                    disabled={isSaving || !saveAction}
                  className={saveStatus === "Сохранено" ? "text-green-500 hover:text-green-300" : "text-y-first hover:text-y-hover"}
                >
                  {saveStatus === "Сохранено" ? (
                    <CheckCheck className="h-4 w-4" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {saveStatus === "Сохранено" ? "Сохранено" : "Сохранить"}
                </Button>
              ) : null}
            </div>
          </div>
          <div
            className="container mx-auto max-w-3xl px-4"
            data-is-edited={isEditMode ? "true" : "false"}
          >
            {!isNewService && !isWelcomeServicePage && isLoading && <p className="text-w-second">Загрузка…</p>}
            {!isNewService && !isWelcomeServicePage && error && (
              <p className="text-red-400">
                {error instanceof Error ? error.message : "Ошибка загрузки"}
              </p>
            )}
            {serviceToRender ? (
              <ServiceFullCard
                service={serviceToRender}
                userAccountPhone={accountProfile?.phone ?? null}
                isNewService={isNewService}
                onRegisterSaveAction={registerSaveAction}
                onSaveStateChange={(state) => {
                  setIsSaving(state.isSaving);
                  setSaveStatus(state.status);
                  setLastSaveSuccess(state.lastSuccess);
                }}
                onServiceCreated={(createdServiceId) => {
                  router.replace(`/service/${createdServiceId}?edit=1`);
                }}
              />
            ) : null}
          </div>
        </PullToRefresh>
      </div>
    </div>
  );
}
