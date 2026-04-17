"use client";

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Label } from '@/ui/label';
import { Card, CardContent, CardFooter } from '@/ui/card';
import { CircleChevronLeft, Loader2 } from 'lucide-react';
import { useRouter } from "next/navigation"
import { apiUrl } from '@/lib/api';


type SignInResponse = {
  access_token: string;
};

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [authErrorMessage, setAuthErrorMessage] = useState('');
  const router = useRouter()

  useEffect(() => {
    if (!authErrorMessage) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setAuthErrorMessage('');
    }, 6000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [authErrorMessage]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password) {
      return;
    }

    setIsLoading(true);
    setAuthErrorMessage('');

    try {
      const response = await fetch(apiUrl('/v1/auth/signin'), {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      if (response.ok) {
        const tokens = (await response.json()) as SignInResponse;
        localStorage.setItem("access_token", tokens.access_token);
        localStorage.removeItem("refresh_token");
        router.push("/profile");
        return;
      }

      if (response.status === 401) {
        setAuthErrorMessage('данные введены некорректно');
        return;
      }

      setAuthErrorMessage('Не удалось выполнить вход. Попробуйте снова.');
    } catch {
      setAuthErrorMessage('Не удалось выполнить вход. Попробуйте снова.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      {authErrorMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-20 rounded-md bg-red-500 px-4 py-2 text-sm text-white shadow-lg">
          {authErrorMessage}
        </div>
      )}

      <div className="absolute top-40 right-[20%] w-96 h-96 bg-blue-200 rounded-full blur-3xl opacity-20 animate-pulse-gentle" />
      <div className="absolute bottom-40 left-[30%] w-64 h-64 bg-purple-200 rounded-full blur-3xl opacity-20 animate-pulse-gentle" />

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
                  onChange={(e) => setEmail(e.target.value)}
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
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-w-second/20 focus:ring-y-hover"
                  required
                />
              </div>
              <Button
                type="submit"
                className="w-full bg-w-first hover:bg-y-hover text-b-first"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Выдаем ключи от аккаунта...
                  </>
                ) : (
                  'Войти'
                )}
              </Button>
            </form>
          </CardContent>
          <CardFooter className="flex justify-center">
            <p className="text-sm text-w-first">
              Нет аккаунта?{' '}
              <Link href="/sign-up" className="text-y-first font-medium hover:underline hover:text-y-hover">
                Зарегистрируйтесь
              </Link>
            </p>
          </CardFooter>
        </Card>
      </motion.div>
    </div>
  );
};