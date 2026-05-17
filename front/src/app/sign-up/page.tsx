"use client";

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Turnstile from 'react-turnstile';
import { useRouter } from 'next/navigation';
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
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [isCaptchaVerified, setIsCaptchaVerified] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [turnstileWidgetId, setTurnstileWidgetId] = useState<string | null>(null);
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

  const isSubmitEnabled =
    isFormReady && Boolean(turnstileSiteKey) && isCaptchaVerified && Boolean(captchaToken);

  const resetCaptcha = () => {
    setCaptchaToken(null);
    setIsCaptchaVerified(false);
    if (turnstileWidgetId && typeof window !== 'undefined') {
      (window as Window & { turnstile?: { reset: (widgetId: string) => void } })
        .turnstile
        ?.reset(turnstileWidgetId);
    }
  };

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
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      {errorMessage && (
        <div className="fixed top-4 left-1/2 z-20 -translate-x-1/2 rounded-md bg-red-500 px-4 py-2 text-sm text-white shadow-lg">
          {errorMessage}
        </div>
      )}
      <div className="absolute top-40 left-[20%] w-96 h-96 bg-purple-200 rounded-full blur-3xl opacity-20 animate-pulse-gentle" />
      <div className="absolute bottom-40 right-[30%] w-64 h-64 bg-blue-200 rounded-full blur-3xl opacity-20 animate-pulse-gentle" />

      <div className="fixed top-4 left-4 z-10">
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
        className="w-full max-w-md z-10"
      >
        <div className="text-center mb-8">
          <Link href="/" className="inline-block">
            <div className="w-12 h-12 bg-b-second rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-y-first" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="2" y1="12" x2="22" y2="12"></line>
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
              </svg>
            </div>
          </Link>
          <h1 className="text-3xl font-bold">Создаем аккаунт</h1>
        </div>

        <Card className="glass-card border-0">
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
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
                      if (captchaToken) {
                        resetCaptcha();
                      }
                    }}
                    className="bg-w-second/20 focus:ring-y-hover"
                    required
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="surname">Фамилия (необязательно)</Label>
                    <Input
                      id="surname"
                      type="text"
                      placeholder="Александров"
                      value={surname}
                      onChange={(e) => {
                        clearError();
                        setSurname(e.target.value);
                        if (captchaToken) {
                          resetCaptcha();
                        }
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
                        if (captchaToken) {
                          resetCaptcha();
                        }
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
                      if (captchaToken) {
                        resetCaptcha();
                      }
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
                      if (captchaToken) {
                        resetCaptcha();
                      }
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
                      if (captchaToken) {
                        resetCaptcha();
                      }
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
                      if (captchaToken) {
                        resetCaptcha();
                      }
                    }}
                    className="bg-w-second/20 focus:ring-y-hover"
                    required={Boolean(turnstileSiteKey)}
                    minLength={8}
                    autoComplete="new-password"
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
                      onLoad={(widgetId: string) => {
                        setTurnstileWidgetId(widgetId);
                      }}
                      onVerify={(token) => {
                        setCaptchaToken(token);
                        setIsCaptchaVerified(true);
                      }}
                      onExpire={() => {
                        setCaptchaToken(null);
                        setIsCaptchaVerified(false);
                      }}
                      onError={() => {
                        setCaptchaToken(null);
                        setIsCaptchaVerified(false);
                        showError('Проверка Cloudflare не прошла, попробуйте еще раз');
                      }}
                    />
                  ) : (
                    <p className="text-xs text-w-second">Сначала заполните корректно все поля; пароли должны совпадать.</p>
                  )}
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