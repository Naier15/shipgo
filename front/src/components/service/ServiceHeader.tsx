"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Building2, Phone, Tag } from "lucide-react";
import EditingField from "@/ui/editiingField";
import { Button } from "@/ui/button";
import { apiJson } from "@/lib/apiClient";
import { telHref } from "@/lib/utils";
import type { Category, Supplier } from "@/dto/document";
import SupplierEditModal from "@/components/service/SupplierEditModal";
import SupplierPicker, {
  NEW_SUPPLIER_OPTION_ID,
  type SupplierTitleOption,
} from "@/components/service/SupplierPicker";
import {
  SUPPLIER_FIELD_DESCRIPTORS,
  buildSupplierFieldValues,
  normalizeSupplierVisibles,
  type SupplierFieldKey,
  type SupplierFieldValues,
} from "@/lib/supplierFields";
import { queryKeys } from "@/lib/queryKeys";

const EMPTY_SUPPLIER_VALUES: SupplierFieldValues = {
  title: "",
  inn: "",
  kpp: "",
  orgn: "",
  bank_name: "",
  bank_account: "",
  bik: "",
  corr_account: "",
  address: "",
  phone: "",
  director: "",
  license: "",
  comment: "",
};

type ServiceHeaderProps = {
  serviceId: number;
  isEdited: boolean;
  isAdmin: boolean;
  isNewService: boolean;
  category: Category;
  title: string;
  description: string;
  supplierRecordId: number;
  supplierValues: SupplierFieldValues;
  visibleSupplierFields: SupplierFieldKey[];
  userAccountPhone?: string | null;
  onCategoryClick: () => void;
  onTitleApply: (value: string) => void;
  onDescriptionApply: (value: string) => void;
  onSupplierApply: (payload: {
    values: SupplierFieldValues;
    visibleFields: SupplierFieldKey[];
    createdSupplierId?: number;
  }) => void;
  onSupplierRecordChange: (payload: {
    supplierRecordId: number;
    values: SupplierFieldValues;
    visibleFields: SupplierFieldKey[];
  }) => void;
};

const ServiceHeader = ({
  serviceId,
  isEdited,
  isAdmin,
  isNewService,
  category,
  title,
  description,
  supplierRecordId,
  supplierValues,
  visibleSupplierFields,
  userAccountPhone,
  onCategoryClick,
  onTitleApply,
  onDescriptionApply,
  onSupplierApply,
  onSupplierRecordChange,
}: ServiceHeaderProps) => {
  const [supplierModalOpen, setSupplierModalOpen] = useState(false);
  const [isPhoneRevealed, setIsPhoneRevealed] = useState(false);
  const [pickerSelectedId, setPickerSelectedId] = useState(
    isNewService ? NEW_SUPPLIER_OPTION_ID : supplierRecordId,
  );

  const { data: supplierOptions = [], isLoading: isSupplierOptionsLoading } = useQuery({
    queryKey: queryKeys.suppliersTitles(),
    queryFn: () => apiJson<SupplierTitleOption[]>("/v1/suppliers"),
    enabled: isAdmin && isEdited,
    staleTime: 30_000,
  });

  useEffect(() => {
    setIsPhoneRevealed(false);
  }, [supplierValues.phone, serviceId]);

  useEffect(() => {
    if (isNewService && supplierRecordId <= 0) {
      setPickerSelectedId(NEW_SUPPLIER_OPTION_ID);
      return;
    }
    if (supplierRecordId > 0) {
      setPickerSelectedId(supplierRecordId);
    }
  }, [isNewService, supplierRecordId]);

  const handleRevealPhone = () => {
    setIsPhoneRevealed(true);
    if (serviceId <= 0) {
      return;
    }
    void apiJson(`/v1/services/${serviceId}/phone-reveal`, { method: "POST" }).catch(() => {
      // Метрика не должна мешать показу номера
    });
  };

  const handlePickerSelect = async (option: { id: number; title: string }) => {
    setPickerSelectedId(option.id);
    if (option.id === NEW_SUPPLIER_OPTION_ID) {
      onSupplierRecordChange({
        supplierRecordId: NEW_SUPPLIER_OPTION_ID,
        values: EMPTY_SUPPLIER_VALUES,
        visibleFields: [],
      });
      return;
    }

    const supplier = await apiJson<Supplier>(`/v1/suppliers/${option.id}`);
    onSupplierRecordChange({
      supplierRecordId: supplier.id,
      values: buildSupplierFieldValues(supplier),
      visibleFields: normalizeSupplierVisibles(supplier.visibles),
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

  const pickerOptions = useMemo(() => {
    if (
      supplierRecordId > 0 &&
      !supplierOptions.some((option) => option.id === supplierRecordId) &&
      supplierValues.title.trim()
    ) {
      return [
        ...supplierOptions,
        { id: supplierRecordId, title: supplierValues.title.trim() },
      ];
    }
    return supplierOptions;
  }, [supplierOptions, supplierRecordId, supplierValues.title]);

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
        <div className="mb-4 flex items-center gap-3">
          <h2 id="supplier-heading" className="flex shrink-0 items-center gap-2 text-sm font-semibold uppercase tracking-wider text-y-first">
            <Building2 className="size-4" aria-hidden />
            Исполнитель
          </h2>
          <div className="ml-auto flex min-w-0 items-center gap-2">
            {isEdited && isAdmin ? (
              <SupplierPicker
                options={pickerOptions}
                selectedId={pickerSelectedId}
                onSelect={(option) => {
                  void handlePickerSelect(option);
                }}
                isLoading={isSupplierOptionsLoading}
              />
            ) : null}
            {isEdited ? (
              <button
                type="button"
                onClick={() => setSupplierModalOpen(true)}
                className="shrink-0 rounded-full border border-y-hover/40 px-3 py-1 text-xs font-medium text-y-first hover:bg-b-second"
              >
                Редактировать
              </button>
            ) : null}
          </div>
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
        createNewSupplier={isAdmin && pickerSelectedId === NEW_SUPPLIER_OPTION_ID}
        onClose={() => setSupplierModalOpen(false)}
        onSave={(payload) => {
          if (payload.createdSupplierId) {
            setPickerSelectedId(payload.createdSupplierId);
          }
          onSupplierApply(payload);
        }}
      />    </>
  );
};

export default ServiceHeader;
