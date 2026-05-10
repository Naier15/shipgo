"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import Turnstile from "react-turnstile";
import { useRouter } from "next/navigation";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Card, CardContent, CardFooter } from "@/ui/card";
import { CircleChevronLeft, Loader2 } from "lucide-react";
import { ApiError, apiJson } from "@/lib/apiClient";

type SignInResponse = {
  access_token: string;
};

function normalizePhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("8")) {
    return `+7${digits.slice(1)}`;
  }
  if (digits.length === 11 && digits.startsWith("7")) {
    return `+${digits}`;
  }
  return `+${digits}`;
}

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [authErrorMessage, setAuthErrorMessage] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [isCaptchaVerified, setIsCaptchaVerified] = useState(false);
  const [isCaptchaExecuting, setIsCaptchaExecuting] = useState(false);
  const [pendingSubmit, setPendingSubmit] = useState(false);
  const [turnstileWidgetId, setTurnstileWidgetId] = useState<string | null>(null);
  const turnstileSiteKey = process.env.TURNSTILE_SITE_KEY ?? "";
  const router = useRouter();

  const isFormReady = useMemo(() => {
    if (password.length === 0) return false;
    const em = email.trim();
    const ph = phone.trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em);
    const phoneDigits = ph.replace(/\D/g, "");
    const phoneOk =
      ph.length > 0 &&
      /^\+?[0-9()\-\s]+$/.test(ph) &&
      phoneDigits.length >= 10 &&
      phoneDigits.length <= 15;
    return emailOk || phoneOk;
  }, [email, phone, password]);

  useEffect(() => {
    if (!authErrorMessage) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setAuthErrorMessage("");
    }, 6000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [authErrorMessage]);

  const resetCaptcha = () => {
    setCaptchaToken(null);
    setIsCaptchaVerified(false);
    setIsCaptchaExecuting(false);
    setPendingSubmit(false);
    if (turnstileWidgetId && typeof window !== "undefined") {
      (window as Window & { turnstile?: { reset: (widgetId: string) => void } })
        .turnstile
        ?.reset(turnstileWidgetId);
    }
  };

  const submitSignIn = async () => {
    setIsLoading(true);
    setAuthErrorMessage("");
    try {
      const em = email.trim();
      const ph = phone.trim();
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em);
      const phoneDigits = ph.replace(/\D/g, "");
      const phoneOk =
        ph.length > 0 &&
        /^\+?[0-9()\-\s]+$/.test(ph) &&
        phoneDigits.length >= 10 &&
        phoneDigits.length <= 15;

      const body: {
        password: string;
        email?: string;
        phone?: string;
        turnstile_token?: string;
      } = { password, turnstile_token: captchaToken ?? undefined };

      if (emailOk && em) {
        body.email = em;
      } else if (phoneOk) {
        body.phone = normalizePhone(ph);
      }

      const tokens = await apiJson<SignInResponse>("/v1/auth/signin", {
        method: "POST",
        body,
      });
      localStorage.setItem("access_token", tokens.access_token);
      localStorage.removeItem("refresh_token");
      router.push("/profile");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setAuthErrorMessage("данные введены некорректно");
      } else if (error instanceof ApiError && error.status === 403) {
        setAuthErrorMessage(error.detail || "Проверка Cloudflare не прошла");
      } else if (error instanceof ApiError && error.status === 400) {
        setAuthErrorMessage(error.detail || "Заполните все поля");
      } else {
        setAuthErrorMessage("Не удалось выполнить вход. Попробуйте снова.");
      }
      resetCaptcha();
    } finally {
      setIsLoading(false);
    }
  };

  const runCaptchaChallenge = () => {
    if (!turnstileWidgetId || typeof window === "undefined") {
      setAuthErrorMessage("Проверка капчи не готова, попробуйте еще раз");
      return;
    }
    setIsCaptchaExecuting(true);
    setPendingSubmit(true);
    (window as Window & { turnstile?: { execute: (widgetId: string) => void } })
      .turnstile
      ?.execute(turnstileWidgetId);
  };

  useEffect(() => {
    if (!pendingSubmit || !captchaToken || !isCaptchaVerified || isLoading) return;
    setPendingSubmit(false);
    void submitSignIn();
  }, [pendingSubmit, captchaToken, isCaptchaVerified, isLoading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isFormReady) {
      return;
    }

    if (!turnstileSiteKey) {
      setAuthErrorMessage("Не настроен ключ Turnstile");
      return;
    }

    setAuthErrorMessage("");
    runCaptchaChallenge();
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4">
      {authErrorMessage && (
        <div className="fixed top-4 left-1/2 z-20 -translate-x-1/2 rounded-md bg-red-500 px-4 py-2 text-sm text-white shadow-lg">
          {authErrorMessage}
        </div>
      )}

      <div className="absolute top-40 right-[20%] h-96 w-96 animate-pulse-gentle rounded-full bg-blue-200 opacity-20 blur-3xl" />
      <div className="absolute bottom-40 left-[30%] h-64 w-64 animate-pulse-gentle rounded-full bg-purple-200 opacity-20 blur-3xl" />

      <div className="fixed left-4 top-4 z-10">
        <Link href="/">
          <Button variant="ghost" size="sm" className="text-y-first hover:text-y-hover">
            <CircleChevronLeft className="" />
            <span>Назад</span>
          </Button>
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="z-10 w-full max-w-xl px-1 sm:px-0"
      >
        <div className="mb-8 text-center">
          <Link href="/" className="inline-block">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-b-second">
              <svg className="h-6 w-6 text-y-first" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="2" y1="12" x2="22" y2="12"></line>
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
              </svg>
            </div>
          </Link>
          <h1 className="text-3xl font-bold text-w-first">Входим в аккаунт</h1>
        </div>

        <Card className="glass-card border-0">
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-3">
                <div className="min-w-0 flex-1 space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="shipgo@example.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (captchaToken) resetCaptcha();
                    }}
                    className="bg-w-second/20 focus:ring-y-hover"
                  />
                </div>
                <span
                  className="shrink-0 self-center pb-2 text-center text-sm font-medium uppercase tracking-wide text-w-second sm:self-auto sm:pb-2.5"
                  aria-hidden
                >
                  или
                </span>
                <div className="min-w-0 flex-1 space-y-2">
                  <Label htmlFor="phone">Телефон</Label>
                  <Input
                    id="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="+7 900 000-00-00"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (captchaToken) resetCaptcha();
                    }}
                    className="bg-w-second/20 focus:ring-y-hover"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Пароль</Label>
                  <Link href="/reset-password" className="text-xs text-y-first hover:text-y-hover">
                    Забыли пароль?
                  </Link>
                </div>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (captchaToken) resetCaptcha();
                  }}
                  className="bg-w-second/20 focus:ring-y-hover"
                  required
                />
              </div>
              <div className="space-y-2">
                {!turnstileSiteKey ? (
                  <p className="text-xs text-red-500">Добавьте `TURNSTILE_SITE_KEY`, чтобы включить проверку.</p>
                ) : isFormReady ? (
                  <Turnstile
                    sitekey={turnstileSiteKey}
                    theme="light"
                    size="flexible"
                    execution="execute"
                    onLoad={(widgetId: string) => {
                      setTurnstileWidgetId(widgetId);
                    }}
                    onVerify={(token) => {
                      setCaptchaToken(token);
                      setIsCaptchaVerified(true);
                      setIsCaptchaExecuting(false);
                    }}
                    onExpire={() => {
                      setCaptchaToken(null);
                      setIsCaptchaVerified(false);
                      setIsCaptchaExecuting(false);
                    }}
                    onError={() => {
                      setCaptchaToken(null);
                      setIsCaptchaVerified(false);
                      setIsCaptchaExecuting(false);
                      setPendingSubmit(false);
                      setAuthErrorMessage("Проверка Cloudflare не прошла, попробуйте еще раз");
                    }}
                  />
                ) : (
                  <p className="text-xs text-w-second">Укажите email или телефон и пароль.</p>
                )}
              </div>
              <Button
                type="submit"
                className="w-full bg-w-first text-b-first hover:bg-y-hover"
                disabled={isLoading || isCaptchaExecuting || !isFormReady || !turnstileSiteKey}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Выдаем ключи от аккаунта...
                  </>
                ) : (
                  "Войти"
                )}
              </Button>
            </form>
          </CardContent>
          <CardFooter className="flex justify-center">
            <p className="text-sm text-w-first">
              Нет аккаунта?{" "}
              <Link href="/sign-up" className="font-medium text-y-first hover:text-y-hover hover:underline">
                Зарегистрируйтесь
              </Link>
            </p>
          </CardFooter>
        </Card>
      </motion.div>
    </div>
  );
}
