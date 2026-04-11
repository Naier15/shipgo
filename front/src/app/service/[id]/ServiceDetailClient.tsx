"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { CircleChevronLeft } from "lucide-react";
import Navbar from "@/components/Navbar";
import ServiceFullCard from "@/components/ServiceFullCard";
import type { Service } from "@/components/ServiceSection";
import { apiUrl } from "@/lib/api";
import Link from "next/link";
import { Button } from "@/ui/button";

export default function ServiceDetailClient() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const contentRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);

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

  const { data, isLoading, error } = useQuery({
    queryKey: ["service", id],
    queryFn: async () => {
      const res = await fetch(apiUrl(`/v1/services/${id}`));
      if (!res.ok) throw new Error("Не удалось загрузить услугу");
      return res.json() as Promise<Service>;
    },
    enabled: Boolean(id),
  });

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
          <div className="md:sticky top-0 z-30 shrink-0 bg-transparent p-2 text-center md:text-left">
            <Link href="/">
              <Button variant="ghost" size="lg" className="text-y-first hover:text-y-hover">
                <CircleChevronLeft className="" />
                <span>Все услуги</span>
              </Button>
            </Link>
          </div>
          <div className="container mx-auto max-w-3xl px-4">
            {isLoading && <p className="text-w-second">Загрузка…</p>}
            {error && (
              <p className="text-red-400">
                {error instanceof Error ? error.message : "Ошибка загрузки"}
              </p>
            )}
            {data ? <ServiceFullCard service={data} /> : null}
          </div>
        </div>
      </div>
    </div>
  );
}
