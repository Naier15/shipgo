"use client";

import { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Turnstile from 'react-turnstile';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Label } from '@/ui/label';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/ui/card';
import { Loader2, CheckCircle2, CircleChevronLeft } from 'lucide-react';
import { toast } from 'sonner';


export default function SignUp() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [isCaptchaVerified, setIsCaptchaVerified] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [turnstileWidgetId, setTurnstileWidgetId] = useState<string | null>(null);
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '';
  const isFormReady = Boolean(name && email && password.length >= 8);

  const resetCaptcha = () => {
    setCaptchaToken(null);
    setIsCaptchaVerified(false);
    if (turnstileWidgetId && typeof window !== 'undefined') {
      (window as Window & { turnstile?: { reset: (widgetId: string) => void } })
        .turnstile
        ?.reset(turnstileWidgetId);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name || !email || !password) {
      toast.error('Пожалуйста, заполните все поля');
      return;
    }

    if (password.length < 8) {
      toast.error('Пароль должен от 8 символов');
      return;
    }

    if (!turnstileSiteKey) {
      toast.error('Не настроен ключ Turnstile');
      return;
    }

    if (!captchaToken || !isCaptchaVerified) {
      toast.error('Подтвердите, что вы не робот');
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);
      setStep(2);
    }, 1500);
  };

  const handleGoToDashboard = () => {
    toast.success('Аккаунт успешно создан!');
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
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

        {step === 1 ? (
          <Card className="glass-card border-0">
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">ФИО</Label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="Александров Александр Александрович"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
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
                      setPassword(e.target.value);
                      if (captchaToken) {
                        resetCaptcha();
                      }
                    }}
                    className="bg-w-second/20 focus:ring-y-hover"
                    required
                    minLength={8}
                  />
                  <p className="text-xs text-w-second">Пароль должен содержать минимум 8 символов и цифры</p>
                </div>
                <div className="space-y-2">
                  {!turnstileSiteKey ? (
                    <p className="text-xs text-red-500">Добавьте `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, чтобы включить проверку.</p>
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
                        toast.error('Проверка Cloudflare не прошла, попробуйте еще раз');
                      }}
                    />
                  ) : (
                    <p className="text-xs text-w-second">Заполните ФИО, Email и пароль, чтобы запустить автоматическую проверку.</p>
                  )}
                </div>
                <Button
                  type="submit"
                  className="w-full bg-w-first hover:bg-y-hover text-b-first"
                  disabled={isLoading || !isCaptchaVerified || !isFormReady || !turnstileSiteKey}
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
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            <Card className="glass-card border-0">
              <CardHeader className="text-center">
                <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-2">
                  <CheckCircle2 className="w-6 h-6 text-green-600" />
                </div>
                <CardTitle>Аккаунт успешно создан!</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <p className="text-slate-600 mb-6">
                  Мы прислали код авторизации на вашу почту <strong>{email}</strong>. Подтвердите авторизацию для перехода в ваш аккаунт.
                </p>
                <Button
                  onClick={handleGoToDashboard}
                  className="w-full bg-black hover:bg-black/80 text-white"
                >
                  Вернуться на главную страницу
                </Button>
              </CardContent>
              <CardFooter className="text-center text-xs text-slate-500">
                You can also check your email for a welcome message with next steps.
              </CardFooter>
            </Card>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};