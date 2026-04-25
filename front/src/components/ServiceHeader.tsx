"use client";

import { Building2, Phone, Tag } from "lucide-react";
import EditingField from "@/ui/editiingField";
import { telHref } from "@/lib/utils";
import type { ApiCategory, ApiService } from "@/types/api";

type ServiceHeaderProps = {
  service: ApiService;
  isEdited: boolean;
  category: ApiCategory;
  title: string;
  description: string;
  onCategoryClick: () => void;
  onTitleApply: (value: string) => void;
  onDescriptionApply: (value: string) => void;
};

const ServiceHeader = ({
  service,
  isEdited,
  category,
  title,
  description,
  onCategoryClick,
  onTitleApply,
  onDescriptionApply,
}: ServiceHeaderProps) => {
  return (
    <>
      <div className="relative grid grid-cols-5 items-stretch gap-6 px-6 pb-4 pt-10">
        <button
          type="button"
          onClick={onCategoryClick}
          className={`absolute top-0 right-0 z-10 inline-flex w-fit items-center gap-1 rounded-full border border-y-hover/10 px-3 py-1 text-xs font-medium text-y-first ${isEdited ? "cursor-pointer hover:bg-b-second/70" : ""}`}
        >
          <Tag className="size-3.5" aria-hidden />
          {category.title}
        </button>
        <EditingField
          isEdited={isEdited}
          editBehavior="always"
          containerClassName="col-span-2"
          value={title}
          onApply={onTitleApply}
          readTag="h1"
          multiline={false}
          className="text-balance text-2xl font-bold tracking-tight text-w-first md:text-3xl"
          inputClassName="w-full rounded-md border border-y-hover/80 bg-b-second px-3 py-2 text-2xl font-bold tracking-tight text-w-first outline-none"
          placeholder="Название"
        />
        <EditingField
          isEdited={isEdited}
          editBehavior="always"
          containerClassName="col-span-3"
          value={description}
          onApply={onDescriptionApply}
          className="border-l-3 border-y-hover/80 pl-3 text-pretty leading-relaxed whitespace-pre-wrap"
          placeholder="Описание"
        />
      </div>

      <section
        className="border-t border-y-hover/25 bg-b-second/40 p-6"
        aria-labelledby="supplier-heading"
      >
        <h2 id="supplier-heading" className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-y-first">
          <Building2 className="size-4" aria-hidden />
          Исполнитель
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-y-hover/20 bg-b-first/80 p-4">
            <p className="text-xs text-w-second">Название</p>
            <p className="mt-1 font-semibold text-w-first">{service.supplier.title || "—"}</p>
          </div>
          <div className="rounded-xl border border-y-hover/20 bg-b-first/80 p-4">
            <p className="flex items-center gap-1.5 text-xs text-w-second">
              ИНН
            </p>
            <p className="mt-1 font-mono text-sm font-semibold tracking-wide text-w-first">
              {service.supplier.inn}
            </p>
          </div>
          {service.supplier.phone ? (
            <div className="rounded-xl border border-y-hover/20 bg-b-first/80 p-4 sm:col-span-2">
              <p className="flex items-center gap-1.5 text-xs text-w-second">
                <Phone className="size-3.5" aria-hidden />
                Телефон
              </p>
              <a
                href={`tel:${telHref(service.supplier.phone)}`}
                className="mt-2 inline-flex text-lg font-semibold text-y-first underline-offset-2 hover:underline"
                aria-label={`Позвонить: ${service.supplier.phone}`}
              >
                {service.supplier.phone}
              </a>
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
};

export default ServiceHeader;
