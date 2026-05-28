"use client";

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthTurnstile from "@/components/auth/AuthTurnstile";
import { useDebouncedTurnstile } from '@/hooks/useDebouncedTurnstile';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Label } from '@/ui/label';
import { Card, CardContent, CardFooter } from '@/ui/card';
import { Loader2, CircleChevronLeft } from 'lucide-react';
import { ApiError, apiJson, setCsrfTokenCache } from '@/lib/apiClient';
import { cn } from '@/lib/utils';


export default function SignUp() {
  const router = useRouter();
  const [surname, setSurname] = useState('');
  const [name, setName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const turnstileSiteKey = process.env.TURNSTILE_SITE_KEY ?? '';

  useEffect(() => {
    if (!errorMessage) return;
    const timeoutId = window.setTimeout(() => {
      setErrorMessage('');
    }, 4000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [errorMessage]);

  const showError = (message: string) => {
    setErrorMessage(message);
  };

  const clearError = () => {
    setErrorMessage('');
  };

  const validateFields = (): string | null => {
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) return 'Заполните имя (минимум 1 символ)';

    const phoneLike = /^\+?[0-9()\-\s]+$/.test(trimmedPhone);
    const phoneDigits = trimmedPhone.replace(/\D/g, '');
    if (!trimmedPhone) return 'Заполните номер телефона';
    if (!phoneLike || phoneDigits.length < 10 || phoneDigits.length > 15) {
      return 'Введите корректный номер телефона';
    }

    const emailLike = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);
    if (!trimmedEmail) return 'Email не должен быть пустым';
    if (!emailLike) return 'Введите корректный email';

    if (password.length < 8) return 'Пароль должен быть длиной минимум 8 символов';
    if (!/\d/.test(password)) return 'Пароль должен содержать хотя бы 1 цифру';

    if (turnstileSiteKey) {
      if (!confirmPassword) return 'Подтвердите пароль';
      if (password !== confirmPassword) return 'Пароли не совпадают';
    }

    return null;
  };

  const normalizePhone = (rawPhone: string): string => {
    const digits = rawPhone.replace(/\D/g, '');
    if (digits.length === 11 && digits.startsWith('8')) {
      return `+7${digits.slice(1)}`;
    }
    if (digits.length === 11 && digits.startsWith('7')) {
      return `+${digits}`;
    }
    return `+${digits}`;
  };

  const isFormReady = useMemo(
    () => validateFields() === null,
    [surname, name, middleName, phone, email, password, confirmPassword, turnstileSiteKey],
  );

  const {
    captchaToken,
    isCaptchaVerified,
    showCaptcha,
    captchaMountKey,
    onAuthFieldChange,
    resetCaptcha,
    turnstileHandlers,
  } = useDebouncedTurnstile(isFormReady);

  const isSubmitEnabled =
    isFormReady && Boolean(turnstileSiteKey) && isCaptchaVerified && Boolean(captchaToken);
  const isAwaitingCaptcha =
    Boolean(turnstileSiteKey) && isFormReady && !isCaptchaVerified;

  const submitRegistration = async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      await apiJson<number>('/v1/auth/signup', {
        method: 'POST',
        body: {
          surname: surname.trim() || null,
          name: name.trim(),
          middle_name: middleName.trim() || null,
          phone: normalizePhone(phone),
          email: email.trim(),
          password,
        },
      });
      const signinResponse = await apiJson<{ access_token: string; csrf_token?: string }>('/v1/auth/signin', {
        method: 'POST',
        body: {
          email: email.trim(),
          password,
          turnstile_token: captchaToken ?? undefined,
        },
      });
      localStorage.setItem("access_token", signinResponse.access_token);
      localStorage.removeItem("refresh_token");
      setCsrfTokenCache(signinResponse.csrf_token);
      router.push("/profile");
    } catch (error) {
      if (error instanceof ApiError) {
        showError(error.detail || 'Не удалось создать аккаунт');
      } else {
        showError('Не удалось создать аккаунт. Попробуйте снова.');
      }
      resetCaptcha();
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationError = validateFields();
    if (validationError) {
      showError(validationError);
      return;
    }

    if (!turnstileSiteKey) {
      showError('Не настроен ключ Turnstile');
      return;
    }

    if (!isCaptchaVerified || !captchaToken) {
      showError('Подтвердите, что вы не робот');
      return;
    }

    clearError();
    await submitRegistration();
  };

  return (
    <div className="relative flex min-h-screen w-full max-w-[100vw] flex-col items-center justify-center overflow-x-hidden p-4">
      {errorMessage && (
        <div className="fixed top-4 left-1/2 z-20 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-md bg-red-500 px-4 py-2 text-sm text-white shadow-lg">
          {errorMessage}
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute top-40 left-[20%] h-64 w-64 rounded-full bg-purple-200 opacity-20 blur-3xl animate-pulse-gentle sm:h-96 sm:w-96" />
        <div className="absolute bottom-40 right-[30%] h-48 w-48 rounded-full bg-blue-200 opacity-20 blur-3xl animate-pulse-gentle sm:h-64 sm:w-64" />
      </div>

      <div className="absolute top-4 left-4 z-30">
        <Button asChild variant="ghost" size="sm" className="text-y-first hover:text-y-hover">
          <Link href="/">
            <CircleChevronLeft />
            <span>Назад</span>
          </Link>
        </Button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="z-10 w-full min-w-0 max-w-md"
      >
        <div className="text-center my-8">
          <Link href="/" className="inline-block">
            <div className="mx-auto flex h-12 w-12 items-center justify-center overflow-hidden rounded-full">
              <img
                src="/logo/ShipGo2.png"
                alt="ShipGo"
                className="h-10 w-10 object-contain"
              />
            </div>
          </Link>
          <h1 className="text-3xl font-bold">Создаем аккаунт</h1>
        </div>

        <Card className="glass-card min-w-0 border-0">
          <CardContent>
            <form onSubmit={handleSubmit} className="min-w-0 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Имя</Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="Александр"
                  value={name}
                  onChange={(e) => {
                    clearError();
                    setName(e.target.value);
                    onAuthFieldChange();
                  }}
                  className="bg-w-second/20 focus:ring-y-hover"
                  required
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="surname">Фамилия</Label>
                  <Input
                    id="surname"
                    type="text"
                    placeholder="Александров"
                    value={surname}
                    onChange={(e) => {
                      clearError();
                      setSurname(e.target.value);
                      onAuthFieldChange();
                    }}
                    className="bg-w-second/20 focus:ring-y-hover"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="middleName">Отчество (необязательно)</Label>
                  <Input
                    id="middleName"
                    type="text"
                    placeholder="Александрович"
                    value={middleName}
                    onChange={(e) => {
                      clearError();
                      setMiddleName(e.target.value);
                      onAuthFieldChange();
                    }}
                    className="bg-w-second/20 focus:ring-y-hover"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Номер телефона</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="+79991234567"
                  value={phone}
                  onChange={(e) => {
                    clearError();
                    setPhone(e.target.value);
                    onAuthFieldChange();
                  }}
                  className="bg-w-second/20 focus:ring-y-hover"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="shipgo@example.com"
                  value={email}
                  onChange={(e) => {
                    clearError();
                    setEmail(e.target.value);
                    onAuthFieldChange();
                  }}
                  className="bg-w-second/20 focus:ring-y-hover"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Пароль</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    clearError();
                    setPassword(e.target.value);
                    onAuthFieldChange();
                  }}
                  className="bg-w-second/20 focus:ring-y-hover"
                  required
                  minLength={8}
                />
                <p className="text-xs text-w-second">Пароль должен содержать минимум 8 символов и хотя бы 1 цифру</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Подтверждение пароля</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => {
                    clearError();
                    setConfirmPassword(e.target.value);
                    onAuthFieldChange();
                  }}
                  className="bg-w-second/20 focus:ring-y-hover"
                  required={Boolean(turnstileSiteKey)}
                  minLength={8}
                  autoComplete="new-password"
                />
              </div>
              <div className="max-w-full space-y-2 overflow-hidden">
                <AuthTurnstile
                  siteKey={turnstileSiteKey}
                  show={showCaptcha}
                  mountKey={captchaMountKey}
                  isFormReady={isFormReady}
                  onLoad={turnstileHandlers.onLoad}
                  onVerify={turnstileHandlers.onVerify}
                  onExpire={turnstileHandlers.onExpire}
                  onError={() => {
                    turnstileHandlers.onError();
                    showError('Проверка Cloudflare не прошла, попробуйте еще раз');
                  }}
                />
              </div>
              <Button
                type="submit"
                className={cn(
                  'w-full',
                  isSubmitEnabled
                    ? 'bg-w-first text-b-first hover:bg-y-hover'
                    : 'cursor-not-allowed bg-w-second/40 text-w-second/80 hover:bg-w-second/40',
                )}
                disabled={isLoading || !isSubmitEnabled}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Создаем аккаунт...
                  </>
                ) : isAwaitingCaptcha ? (
                  <Loader2 className="mx-auto h-4 w-4 animate-spin" aria-label="Ожидание проверки" />
                ) : (
                  'Создать аккаунт'
                )}
              </Button>
            </form>
          </CardContent>
          <CardFooter className="flex justify-center">
            <p className="text-sm text-w-first">
              Уже есть аккаунт?{' '}
              <Link href="/sign-in" className="text-y-first font-medium hover:underline hover:text-y-hover">
                Войти
              </Link>
            </p>
          </CardFooter>
        </Card>
      </motion.div>
    </div>
  );
};