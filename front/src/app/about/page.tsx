"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import AddDocumentModal from "@/components/AddDocumentModal";
import { PullToRefresh } from "@/components/PullToRefresh";
import { apiRequest, toApiError } from "@/lib/apiClient";
import { FileImage, FilePlus2, FileText, Loader2, X } from "lucide-react";

const ADMIN_EMAIL = "shipgo@mail.ru";

type QueuedAttachment = {
  clientId: string;
  title: string;
  file: File;
};

function createClientId(): string {
  if (typeof globalThis !== "undefined" && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return `about-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function AboutPage() {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState<QueuedAttachment[]>([]);
  const [previewById, setPreviewById] = useState<Map<string, string>>(() => new Map());

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newDocTitle, setNewDocTitle] = useState("");
  const [newDocFile, setNewDocFile] = useState<File | null>(null);
  const [newDocPrimary, setNewDocPrimary] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState(false);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;

    const onScroll = () => setIsScrolled(element.scrollTop > 10);
    onScroll();
    element.addEventListener("scroll", onScroll, { passive: true });
    return () => element.removeEventListener("scroll", onScroll);
  }, []);

  const handlePullRefresh = useCallback(async () => {
    router.refresh();
  }, [router]);

  useEffect(() => {
    const created: string[] = [];
    const next = new Map<string, string>();
    attachments.forEach((item) => {
      if (item.file.type.startsWith("image/")) {
        const url = URL.createObjectURL(item.file);
        created.push(url);
        next.set(item.clientId, url);
      }
    });
    setPreviewById(next);
    return () => {
      created.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [attachments]);

  const resetNewDocumentForm = () => {
    setNewDocTitle("");
    setNewDocFile(null);
    setNewDocPrimary(false);
  };

  const queueAttachment = () => {
    if (!newDocFile) return;
    const fallbackTitle = newDocFile.name.replace(/\.[^.]+$/, "");
    setAttachments((prev) => [
      ...prev,
      {
        clientId: createClientId(),
        title: newDocTitle.trim() || fallbackTitle,
        file: newDocFile,
      },
    ]);
    setAddModalOpen(false);
    resetNewDocumentForm();
  };

  const removeAttachment = (clientId: string) => {
    setAttachments((prev) => prev.filter((item) => item.clientId !== clientId));
  };

  const handleSubmit = async () => {
    const trimmed = message.trim();
    if (!trimmed) {
      setSubmitError("Введите текст обращения");
      setSubmitSuccess(false);
      return;
    }
    setSubmitError("");
    setSubmitSuccess(false);
    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("message", trimmed);
      formData.append(
        "titles",
        JSON.stringify(attachments.map((item) => item.title)),
      );
      attachments.forEach((item) => {
        formData.append("files", item.file);
      });
      await apiRequest("/v1/feedback", {
        method: "POST",
        body: formData,
        retryOnAuthError: false,
      });
      setSubmitSuccess(true);
      setMessage("");
      setAttachments([]);
    } catch (error) {
      const apiError = toApiError(error, "Не удалось отправить обращение");
      setSubmitError(apiError.detail || apiError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden">
      {/* Обёртка: во flex-колонке внутренний sticky у header иногда не цепляется к viewport */}
      <div className="sticky top-0 z-60 shrink-0 w-full">
        <Navbar
          isScrolled={isScrolled}
          onSearchSubmit={(query) => {
            const normalized = query.trim();
            if (normalized) {
              router.push(`/?q=${encodeURIComponent(normalized)}`);
              return;
            }
            router.push("/");
          }}
          onLogoClick={() => router.push("/")}
        />
      </div>

      <PullToRefresh
        scrollRef={scrollRef}
        onRefresh={handlePullRefresh}
        enabled={!addModalOpen}
        className="min-h-0 flex-1"
      >
      <main className="container mx-auto max-w-3xl px-6 pb-16 pt-10">
        <h1 className="text-center text-xl font-semibold leading-snug text-w-first md:text-2xl">
          Мы рады создавать для Вас свободный и прозрачный рынок услуг по обслуживанию
          судов
        </h1>

        <p className="mt-8 text-left text-w-second">
          Прямая связь с администрацией сайта:{" "}
          <Link
            href={`mailto:${ADMIN_EMAIL}`}
            className="font-medium text-y-first underline-offset-2 hover:text-y-hover hover:underline"
          >
            {ADMIN_EMAIL}
          </Link>
        </p>

        <p className="mt-4 text-left text-w-second">
          Напишите нам, если у вас возникли вопросы, предложения или вы столкнулись с проблемами на сайте
        </p>

        <div className="mt-5 space-y-6">
          <label className="block space-y-2">
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={6}
              placeholder="Текст обращения…"
              className="min-h-40 w-full resize-y rounded-xl border border-y-hover/40 bg-b-second px-4 py-3 text-sm leading-relaxed text-w-first outline-none focus-visible:ring-2 focus-visible:ring-y-first/50"
            />
          </label>

          <section aria-labelledby="about-attachments-heading">
            <h2
              id="about-attachments-heading"
              className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-y-first"
            >
              <FileImage className="size-4" aria-hidden />
              Прикреплённые документы
            </h2>

            <ul className="flex flex-wrap gap-3">
              <li>
                <button
                  type="button"
                  onClick={() => setAddModalOpen(true)}
                  aria-label="Добавить документ"
                  className="relative block overflow-hidden rounded-xl border-2 border-dashed border-y-first/60 bg-b-second/60 transition-colors hover:border-y-first hover:bg-b-second"
                >
                  <div className="flex h-20 w-20 items-center justify-center text-y-first sm:h-24 sm:w-24">
                    <FilePlus2 className="size-7" />
                  </div>
                </button>
              </li>

              {attachments.map((item) => {
                const previewUrl = previewById.get(item.clientId);
                const isImage = item.file.type.startsWith("image/");
                return (
                  <li key={item.clientId}>
                    <div className="relative">
                      <div className="relative block overflow-hidden rounded-xl border-2 border-dashed border-y-first/60 bg-b-second/40">
                        {isImage && previewUrl ? (
                          <img
                            src={previewUrl}
                            alt=""
                            className="h-20 w-20 object-cover sm:h-24 sm:w-24"
                          />
                        ) : (
                          <div className="flex h-20 w-20 flex-col items-center justify-center gap-1 bg-b-second px-1 text-center text-y-first sm:h-24 sm:w-24">
                            <FileText className="size-7 shrink-0" />
                            <span className="line-clamp-2 w-full text-[10px] leading-tight text-w-second">
                              {item.title}
                            </span>
                          </div>
                        )}
                        {isImage && previewUrl ? (
                          <span className="absolute bottom-1 right-1 max-w-[90%] truncate rounded bg-b-first/90 px-1.5 py-0.5 text-[10px] text-y-first">
                            {item.title}
                          </span>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeAttachment(item.clientId)}
                        className="absolute -right-2 -top-2 inline-flex size-5 items-center justify-center rounded-full border border-y-hover/40 bg-b-first text-w-second transition-colors hover:bg-b-second hover:text-w-first"
                        aria-label={`Удалить ${item.title}`}
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {submitError ? (
            <p className="text-center text-sm text-red-400" role="alert">
              {submitError}
            </p>
          ) : null}
          {submitSuccess ? (
            <p className="text-center text-sm text-emerald-400">
              Спасибо! Мы рассмотрим ваше обращение
            </p>
          ) : null}

          <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void handleSubmit()}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-y-hover/40 bg-y-first px-6 py-2.5 text-sm font-semibold text-b-first transition-colors hover:bg-y-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                  Отправка…
                </>
              ) : (
                "Отправить"
              )}
            </button>
          </div>
        </div>
      </main>
      </PullToRefresh>

      <AddDocumentModal
        open={addModalOpen}
        title={newDocTitle}
        primary={newDocPrimary}
        canChoosePrimary={false}
        onTitleChange={setNewDocTitle}
        onFileChange={(file) => {
          setNewDocFile(file);
          if (!file) setNewDocPrimary(false);
        }}
        onPrimaryChange={setNewDocPrimary}
        onSave={queueAttachment}
        onClose={() => {
          setAddModalOpen(false);
          resetNewDocumentForm();
        }}
        saveDisabled={!newDocFile}
      />
    </div>
  );
}
