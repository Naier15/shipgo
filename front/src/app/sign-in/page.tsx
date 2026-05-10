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

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [authErrorMessage, setAuthErrorMessage] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [isCaptchaVerified, setIsCaptchaVerified] = useState(false);
  const [isCaptchaExecuting, setIsCaptchaExecuting] = useState(false);
  const [pendingSubmit, setPendingSubmit] = useState(false);
  const [turnstileWidgetId, setTurnstileWidgetId] = useState<string | null>(null);
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
  const router = useRouter();

  const isFormReady = useMemo(() => {
    const em = email.trim();
    return em.length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em) && password.length > 0;
  }, [email, password]);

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
      const tokens = await apiJson<SignInResponse>("/v1/auth/signin", {
        method: "POST",
        body: {
          email: email.trim(),
          password,
          turnstile_token: captchaToken ?? undefined,
        },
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
        className="z-10 w-full max-w-md"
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
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="shipgo@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (captchaToken) resetCaptcha();
                  }}
                  className="bg-w-second/20 focus:ring-y-hover"
                  required
                />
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
                  <p className="text-xs text-red-500">Добавьте `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, чтобы включить проверку.</p>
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
                  <p className="text-xs text-w-second">Введите корректный email и пароль.</p>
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
