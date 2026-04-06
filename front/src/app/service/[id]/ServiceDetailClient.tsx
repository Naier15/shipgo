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
    <div className="flex h-screen flex-col overflow-hidden">
      <Navbar
        isScrolled={isScrolled}
        onLogoClick={() => router.push("/")}
      />
      <div ref={contentRef} className="flex-1 overflow-y-auto bg-b-second">
        <div className="fixed m-3">
          <Link href="/">
            <Button variant="ghost" size="lg" className="text-y-first hover:text-y-hover">
              <CircleChevronLeft className="" />
              <span>На главную</span>
            </Button>
          </Link>
        </div>
        <div className="container mx-auto max-w-3xl px-4 py-8">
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
  );
}
