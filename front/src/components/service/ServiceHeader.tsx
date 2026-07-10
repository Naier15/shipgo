"use client";

import { useEffect, useMemo, useState } from "react";
import { Building2, Phone, Tag } from "lucide-react";
import EditingField from "@/ui/editiingField";
import { Button } from "@/ui/button";
import { apiJson } from "@/lib/apiClient";
import { telHref } from "@/lib/utils";
import type { Category } from "@/dto/document";
import SupplierEditModal from "@/components/service/SupplierEditModal";
import {
  SUPPLIER_FIELD_DESCRIPTORS,
  type SupplierFieldKey,
  type SupplierFieldValues,
} from "@/lib/supplierFields";

type ServiceHeaderProps = {
  serviceId: number;
  isEdited: boolean;
  category: Category;
  title: string;
  description: string;
  supplierValues: SupplierFieldValues;
  visibleSupplierFields: SupplierFieldKey[];
  userAccountPhone?: string | null;
  onCategoryClick: () => void;
  onTitleApply: (value: string) => void;
  onDescriptionApply: (value: string) => void;
  onSupplierApply: (payload: {
    values: SupplierFieldValues;
    visibleFields: SupplierFieldKey[];
  }) => void;
};

const ServiceHeader = ({
  serviceId,
  isEdited,
  category,
  title,
  description,
  supplierValues,
  visibleSupplierFields,
  userAccountPhone,
  onCategoryClick,
  onTitleApply,
  onDescriptionApply,
  onSupplierApply,
}: ServiceHeaderProps) => {
  const [supplierModalOpen, setSupplierModalOpen] = useState(false);
  const [isPhoneRevealed, setIsPhoneRevealed] = useState(false);

  useEffect(() => {
    setIsPhoneRevealed(false);
  }, [supplierValues.phone, serviceId]);

  const handleRevealPhone = () => {
    setIsPhoneRevealed(true);
    if (serviceId <= 0) {
      return;
    }
    void apiJson(`/v1/services/${serviceId}/phone-reveal`, { method: "POST" }).catch(() => {
      // Метрика не должна мешать показу номера
    });
  };

  const supplierCards = useMemo(() => {
    return SUPPLIER_FIELD_DESCRIPTORS.filter((descriptor) => visibleSupplierFields.includes(descriptor.key)).map(
      (descriptor) => ({
        key: descriptor.key,
        label: descriptor.label,
        value: supplierValues[descriptor.key].trim(),
        isPhone: descriptor.key === "phone",
      }),
    );
  }, [supplierValues, visibleSupplierFields]);

  return (
    <>
      <div className="relative flex min-w-0 flex-col gap-4 px-6 pb-4 pt-10">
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
          containerClassName="w-full min-w-0"
          value={title}
          onApply={onTitleApply}
          readTag="h1"
          multiline={false}
          className="w-full text-balance text-2xl font-bold tracking-tight text-w-first md:text-3xl text-center"
          inputClassName="w-full rounded-md border border-y-hover/80 bg-b-second px-3 py-2 text-2xl font-bold tracking-tight text-w-first outline-none"
          placeholder="Название"
        />
        <EditingField
          isEdited={isEdited}
          editBehavior="always"
          containerClassName="w-full min-w-0"
          value={description}
          onApply={onDescriptionApply}
          className="w-full max-w-full wrap-break-word text-justify text-pretty leading-relaxed whitespace-pre-wrap"
          inputClassName="min-h-45 w-full max-w-full rounded-md border border-y-hover/80 bg-b-second px-3 py-2 text-justify leading-relaxed text-w-first outline-none"
          placeholder="Описание"
        />
      </div>

      <section
        className="border-t border-y-hover/25 bg-b-second/40 p-6"
        aria-labelledby="supplier-heading"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="supplier-heading" className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-y-first">
            <Building2 className="size-4" aria-hidden />
            Исполнитель
          </h2>
          {isEdited ? (
            <button
              type="button"
              onClick={() => setSupplierModalOpen(true)}
              className="rounded-full border border-y-hover/40 px-3 py-1 text-xs font-medium text-y-first hover:bg-b-second"
            >
              Редактировать
            </button>
          ) : null}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {supplierCards.length === 0 ? (
            <div className="sm:col-span-2 rounded-xl border border-y-hover/20 bg-b-first/50 p-4 text-sm text-w-second">
              Не указано
            </div>
          ) : supplierCards.map((card, index) => {
            const shouldStretchLast = supplierCards.length % 2 === 1 && index === supplierCards.length - 1;
            return (
              <div
                key={card.key}
                className={`rounded-xl border border-y-hover/20 bg-b-first/80 p-4 ${shouldStretchLast ? "sm:col-span-2" : ""}`}
              >
                <p className="flex items-center gap-1.5 text-xs text-w-second">
                  {card.isPhone ? <Phone className="size-3.5" aria-hidden /> : null}
                  {card.label}
                </p>
                {card.isPhone && card.value ? (
                  !isEdited && !isPhoneRevealed ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleRevealPhone}
                      className="mt-2 w-full cursor-pointer border-y-hover/40 text-y-first hover:bg-b-second hover:text-y-hover"
                    >
                      Показать номер
                    </Button>
                  ) : (
                    <a
                      href={`tel:${telHref(card.value)}`}
                      className="mt-2 inline-flex text-lg font-semibold text-y-first underline-offset-2 hover:underline"
                      aria-label={`Позвонить: ${card.value}`}
                    >
                      {card.value}
                    </a>
                  )
                ) : (
                  <p
                    className={`mt-1 text-sm font-semibold wrap-break-word text-justify whitespace-pre-wrap ${card.value ? "text-w-first" : "text-w-second/70"}`}
                  >
                    {card.value || "—"}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
      <SupplierEditModal
        open={supplierModalOpen}
        initialValues={supplierValues}
        initialVisibleFields={visibleSupplierFields}
        userAccountPhone={userAccountPhone}
        onClose={() => setSupplierModalOpen(false)}
        onSave={onSupplierApply}
      />
    </>
  );
};

export default ServiceHeader;
