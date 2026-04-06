"use client";

import Navbar from "@/components/Navbar";
import { motion } from "framer-motion";
import { useInView } from "react-intersection-observer";
import { User, Package, Settings, LogOut } from "lucide-react";
import { Button } from "@/ui/button";
import Link from "next/link";

const ProfilePage = () => {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar isScrolled={false} onLogoClick={function (): void {
        throw new Error("Function not implemented.");
      } } />

      <section className="pt-28 pb-24 px-6">
        <div className="container mx-auto max-w-6xl">

          {/* Заголовок */}
          <motion.div
            ref={ref}
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5 }}
            className="mb-12"
          >
            <h1 className="text-3xl md:text-4xl font-bold mb-3">
              Личный кабинет
            </h1>
            <p className="text-slate-600">
              Управляйте своими услугами и настройками аккаунта
            </p>
          </motion.div>

          {/* Основная сетка */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

            {/* Левая колонка — профиль */}
            <div className="glass-card p-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-full bg-y-first flex items-center justify-center">
                  <User className="w-8 h-8 text-b-first" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold">Иван Петров</h2>
                  <p className="text-sm text-slate-500">
                    example@mail.com
                  </p>
                </div>
              </div>

              <Link href={'/'} className="w-full text-red-500 flex flex-row">
                <LogOut className="w-4 h-4 mr-2" />
                Выйти
              </Link>
            </div>

            {/* Правая часть */}
            <div className="
              md:col-span-2 
              grid gap-6
              border-t pt-6
              md:border-t-0 md:pt-0
              md:border-l md:pl-6
              border-y-first
            ">

              {/* Мои услуги */}
              <div className="glass-card p-6">
                <div className="flex items-center gap-3 mb-10">
                  <Package className="w-5 h-5 text-y-first" />
                  <h3 className="text-lg text-y-first font-semibold">Мои услуги</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-w-first/6 cursor-pointer glass-card p-6 hover-scale hover:border border-y-first rounded-2xl transition-all duration-200 hover:scale-105 hover:shadow-[0_0_8px_#FFEA70] hover:bg-b-first">
                    <p className="font-medium">Аренда лайнера</p>
                    <p className="text-sm text-slate-500">
                      Активна
                    </p>
                  </div>

                  <div className="bg-w-first/6 cursor-pointer glass-card p-6 hover-scale hover:border border-y-first rounded-2xl transition-all duration-200 hover:scale-105 hover:shadow-[0_0_8px_#FFEA70] hover:bg-b-first">
                    <p className="font-medium">Ремонт винта</p>
                    <p className="text-sm text-slate-500">
                      В обработке
                    </p>
                  </div>

                  <div className="bg-w-first/6 cursor-pointer glass-card p-6 hover-scale hover:border border-y-first rounded-2xl transition-all duration-200 hover:scale-105 hover:shadow-[0_0_8px_#FFEA70] hover:bg-b-first">
                    <p className="font-medium">Ремонт винта</p>
                    <p className="text-sm text-slate-500">
                      В обработке
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default ProfilePage;
