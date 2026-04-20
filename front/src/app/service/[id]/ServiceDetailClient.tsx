"use client";

import { useParams, useRouter } from "next/navigation";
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

export default function ServiceDetailClient() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const contentRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isEdited, setIsEdited] = useState(false);
  const [backHref, setBackHref] = useState("/");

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

  const [saveRequestId, setSaveRequestId] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["service", id],
    queryFn: async () => {
      const res = await fetch(apiUrl(`/v1/services/${id}`));
      if (!res.ok) throw new Error("Не удалось загрузить услугу");
      return res.json() as Promise<Service>;
    },
    enabled: Boolean(id),
  });

  useEffect(() => {
    const accessToken = localStorage.getItem("access_token");
    if (!accessToken || !data) {
      setIsEdited(false);
      return;
    }

    const payload = decodeJwtPayload(accessToken);
    const tokenUserId = Number(payload?.sub);
    if (!Number.isInteger(tokenUserId) || tokenUserId <= 0) {
      setIsEdited(false);
      return;
    }

    const belongsToCurrentUser = data.supplier.id === tokenUserId;
    setIsEdited(belongsToCurrentUser);
  }, [data]);

  useEffect(() => {
    const previousPath = sessionStorage.getItem("previousPath");
    if (previousPath === "/" || previousPath === "/profile") {
      setBackHref(previousPath);
      return;
    }
    setBackHref(isEdited ? "/profile" : "/");
  }, [isEdited]);

  useEffect(() => {
    if (saveStatus !== "Изменения сохранены") {
      return;
    }
    const timeoutId = window.setTimeout(() => {
      setSaveStatus("");
    }, 5000);
    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [saveStatus]);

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
            <div className="flex items-center justify-between">
              <Link href={backHref}>
                <Button variant="ghost" size="lg" className="text-y-first hover:text-y-hover">
                  <CircleChevronLeft className="" />
                  <span>{backHref === "/profile" ? "Назад" : "Все услуги"}</span>
                </Button>
              </Link>
              {isEdited ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  onClick={() => {
                    setIsSaving(true);
                    setSaveStatus("");
                    setSaveRequestId((previous) => previous + 1);
                  }}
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
            data-is-edited={isEdited ? "true" : "false"}
          >
            {isLoading && <p className="text-w-second">Загрузка…</p>}
            {error && (
              <p className="text-red-400">
                {error instanceof Error ? error.message : "Ошибка загрузки"}
              </p>
            )}
            {data ? (
              <ServiceFullCard
                service={data}
                isEdited={isEdited}
                saveRequestId={saveRequestId}
                onSaveComplete={({ success, message }) => {
                  setIsSaving(false);
                  setSaveStatus(message);
                  if (success) {
                    void refetch();
                  }
                }}
              />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
