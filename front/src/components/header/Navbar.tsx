"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { CircleHelp, MapPin, Menu, Search, X, UserRoundCheck } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Moto from "@/components/header/Moto";
import { Button } from "@/ui/button";
import Logo from "./Logo";
import { isAccessTokenValid, refreshTokens } from "@/lib/authTokens";


interface NavbarProps {
  isScrolled: boolean;
  onLogoClick: () => void;
  searchQuery?: string;
  onSearchSubmit?: (query: string) => void;
}

const Navbar = (props: NavbarProps) => {
  const [isBurgerMenuOpen, setBurgerMenuOpen] = useState(false);
  const [searchInput, setSearchInput] = useState(props.searchQuery ?? "");
  const [city, setCity] = useState("vladivostok");
  const pathname = usePathname();
  const router = useRouter();
  const [authSession, setAuthSession] = useState<"loading" | "guest" | "signedIn">("loading");
  const motos = [
    <Moto
      key="1"
      logo_text="ShipGo"
      description="Услуги по обслуживанию и ремонту судов"
    />,
    <Moto
      key="2"
      logo_text="ShipGo"
      description="Мы выстраиваем долгосрочные отношения"
    />,
    <Moto
      key="3"
      logo_text="Подсказка"
      description={pathname === "/"
        ? "Нажмите, чтобы переместиться наверх"
        : "Нажмите, для перехода на главную страницу"}
    />
  ];

  const [index, setIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % motos.length);
    }, 8000);

    return () => clearInterval(interval);
  }, []);

  // Закрытие мобильного меню при смене маршрута
  useEffect(() => {
    setBurgerMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const currentPath = sessionStorage.getItem("currentPath");
    if (currentPath && currentPath !== pathname) {
      sessionStorage.setItem("previousPath", currentPath);
    }
    sessionStorage.setItem("currentPath", pathname);
  }, [pathname]);

  useEffect(() => {
    setSearchInput(props.searchQuery ?? "");
  }, [props.searchQuery]);

  useEffect(() => {
    let cancelled = false;
    setAuthSession("loading");

    const run = async () => {
      const token = localStorage.getItem("access_token");
      if (!token) {
        if (!cancelled) setAuthSession("guest");
        return;
      }
      if (isAccessTokenValid(token)) {
        if (!cancelled) setAuthSession("signedIn");
        return;
      }
      const ok = await refreshTokens();
      if (cancelled) return;
      if (ok) {
        setAuthSession("signedIn");
      } else {
        localStorage.removeItem("access_token");
        setAuthSession("guest");
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  const handleLogoClick = () => {
    if (pathname === "/profile") {
      router.push("/");
      return;
    }
    props.onLogoClick();
  };

  const handleSearchSubmit = () => {
    props.onSearchSubmit?.(searchInput.trim());
  };

  const handleClearSearch = () => {
    setSearchInput("");
    props.onSearchSubmit?.("");
  };


  return (
    <div className="sticky top-0 z-60 w-full shrink-0">
      <header
        className={`transition-all duration-300 bg-[#141414] ${isBurgerMenuOpen
          ? "border-b border-y-hover/30"
          : "border-b-2 border-y-hover rounded-b-xl"
          } ${props.isScrolled
          ? "backdrop-blur-xs shadow-sm py-2"
          : "py-3"
          }`}
      >
        <div className="container mx-auto flex items-center justify-between gap-4 px-4 lg:px-0">
          {/* Левый край — логотип */}
          <button
            type="button"
            onClick={handleLogoClick}
            className="flex items-center justify-start text-left cursor-pointer gap-2"
          >
            <Logo />
            <div className="text-md text-left">
              <AnimatePresence mode="wait">
                <motion.div
                  key={index}
                  initial={{ y: -20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 20, opacity: 0 }}
                  transition={{ duration: 0.6 }}
                >
                  {motos[index]}
                </motion.div>
              </AnimatePresence>
            </div>
          </button>

          {/* Центр — поиск (только для больших экранов) */}
          <div className="hidden lg:flex items-center flex-1 justify-end gap-2">
            <div className="relative w-full max-w-84">
              <input
                type="text"
                placeholder="Поиск"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    handleSearchSubmit();
                  }
                }}
                className="w-full px-3 py-1 pr-9 rounded-md border border-gray-300 bg-w-first text-gray-800 focus:outline-none focus:ring-1 focus:ring-y-hover"
              />
              {searchInput && (
                <button
                  type="button"
                  aria-label="Очистить поиск"
                  onClick={handleClearSearch}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          {/* Правый край — контакты и вход (только для больших экранов) */}
          <div className="hidden lg:flex items-center justify-end gap-4">
            <div className="group relative shrink-0">
              <MapPin
                className="pointer-events-none absolute left-0 top-1/2 size-4 -translate-y-1/2 text-w-first transition-colors group-hover:text-y-hover"
                aria-hidden
              />
              <select
                aria-label="Город"
                value={city}
                onChange={(event) => setCity(event.target.value)}
                className="cursor-pointer appearance-none bg-transparent py-1 pl-5 pr-0 text-sm font-medium text-w-first transition-colors hover:text-y-hover focus:outline-none"
              >
                <option value="vladivostok" className="bg-b-second text-w-first">
                  Владивосток
                </option>
              </select>
              {/* <ChevronDown
                className="pointer-events-none absolute right-0 top-1/2 size-4 -translate-y-1/2 text-w-first transition-colors group-hover:text-y-hover"
                aria-hidden
              /> */}
            </div>
            <Link
              href="/about"
              className="text-sm font-medium text-w-first hover:text-y-hover"
            >
              Помощь
            </Link>
            {authSession === "signedIn" ? (
              <Link
                href="/profile"
                className="flex h-10 w-10 items-center justify-center rounded-full text-green-600 transition-colors hover:bg-y-hover hover:text-b-first"
                aria-label="Профиль"
              >
                <UserRoundCheck className="size-6" strokeWidth={2} />
              </Link>
            ) : authSession === "loading" ? (
              <span className="inline-block h-10 w-24 rounded-md bg-w-first/10" aria-hidden />
            ) : (
              <Link href="/sign-in">
                <Button className="cursor-pointer bg-y-first hover:bg-y-hover text-b-first">
                  Войти в аккаунт
                </Button>
              </Link>
            )}
          </div>

          {/* Мобильное меню (мобилки и планшеты) */}
          <div className="flex mx-2 lg:hidden">
            <button
              type="button"
              className="text-y-first p-2"
              aria-label={isBurgerMenuOpen ? "Закрыть меню" : "Открыть меню"}
              aria-expanded={isBurgerMenuOpen}
              onClick={() => setBurgerMenuOpen(!isBurgerMenuOpen)}
            >
              {isBurgerMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </header>

      {/* Burger Menu — под navbar, в потоке документа */}
      <AnimatePresence>
        {isBurgerMenuOpen ? (
          <motion.div
            key="burger-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="lg:hidden overflow-hidden rounded-b-xl border-b-2 border-y-hover bg-[#141414]/98 shadow-[0_16px_48px_-12px_rgba(0,0,0,0.75)] backdrop-blur-md"
          >
            <div className="container mx-auto flex flex-col gap-1 px-6 py-4">
              <div className="relative flex w-full items-center justify-center rounded-md border border-gray-300 bg-w-first px-8 py-2 focus-within:ring-1 focus-within:ring-y-hover">
                <div className="flex max-w-full items-center gap-1.5">
                  <Search className="size-4 shrink-0 text-slate-500" aria-hidden />
                  <input
                    type="text"
                    inputMode="search"
                    enterKeyHint="search"
                    placeholder="Поиск"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        handleSearchSubmit();
                      }
                    }}
                    style={{ width: `${Math.max(searchInput.length, 5)}ch` }}
                    className="max-w-full bg-transparent text-gray-800 outline-none placeholder:text-gray-500"
                  />
                </div>
                {searchInput ? (
                  <button
                    type="button"
                    aria-label="Очистить поиск"
                    onClick={handleClearSearch}
                    className="absolute bg-w-first right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700"
                  >
                    <X size={16} />
                  </button>
                ) : null}
              </div>
              <label className="group flex w-full cursor-pointer items-center justify-center gap-1 rounded-xl px-4 py-3 transition-colors hover:bg-b-second active:bg-b-second/80">
                <MapPin
                  className="size-4 shrink-0 text-w-first transition-colors group-hover:text-y-hover"
                  aria-hidden
                />
                <select
                  aria-label="Город"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  className="cursor-pointer appearance-none bg-transparent text-base font-medium text-w-first transition-colors group-hover:text-y-hover focus:outline-none"
                >
                  <option value="vladivostok" className="bg-b-second text-w-first">
                    Владивосток
                  </option>
                </select>
              </label>
              <Link
                href="/about"
                className="flex items-center justify-center gap-1 rounded-xl px-4 py-3 text-base font-medium text-w-first transition-colors hover:bg-b-second hover:text-y-hover active:bg-b-second/80"
              >
                <CircleHelp className="size-4 shrink-0" aria-hidden />
                Помощь
              </Link>
              <div className="flex flex-col gap-2">
                {authSession === "signedIn" ? (
                  <Link
                    href="/profile"
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-y-hover/45 bg-b-second/90 py-3.5 text-w-first transition-colors hover:border-y-hover hover:bg-b-second hover:text-y-first"
                  >
                    <UserRoundCheck className="size-6 shrink-0 text-y-first" strokeWidth={2} />
                    <span className="font-medium">Профиль</span>
                  </Link>
                ) : authSession === "loading" ? (
                  <div className="h-12 w-full animate-pulse rounded-xl bg-w-second/15" aria-hidden />
                ) : (
                  <Link href="/sign-in" className="w-full">
                    <Button className="h-12 w-full cursor-pointer rounded-xl bg-y-first text-base font-semibold text-b-first hover:bg-y-hover">
                      Войти в аккаунт
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
};

export default Navbar;
