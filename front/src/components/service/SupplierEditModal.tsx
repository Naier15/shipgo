"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import {
  SUPPLIER_DEFAULT_LABELS,
  SUPPLIER_FIELD_DESCRIPTORS,
  supplierToApiBody,
  type SupplierFieldKey,
  type SupplierFieldValues,
} from "@/lib/supplierFields";
import { waitForFieldCommit } from "@/lib/flushActiveField";
import { apiJson, toApiError } from "@/lib/apiClient";

type SupplierEditModalProps = {
  open: boolean;
  initialValues: SupplierFieldValues;
  initialVisibleFields: SupplierFieldKey[];
  /** Телефон из профиля пользователя (таблица user): подставляется, если в исполнителе телефон пустой. */
  userAccountPhone?: string | null;
  /** Admin: создать новую запись supplier при нажатии «Сохранить». */
  createNewSupplier?: boolean;
  onClose: () => void;
  onSave: (payload: {
    values: SupplierFieldValues;
    visibleFields: SupplierFieldKey[];
    createdSupplierId?: number;
  }) => void;
};

type OrganisationLookup = {
  title: string | null;
  inn: string | null;
  kpp: string | null;
  orgn: string | null;
  address: string | null;
  phone: string | null;
};

const LOOKUP_COLUMNS: { key: keyof OrganisationLookup; label: string }[] = [
  { key: "title", label: "Название" },
  { key: "inn", label: "ИНН" },
  { key: "kpp", label: "КПП" },
  { key: "orgn", label: "ОГРН" },
  { key: "address", label: "Адрес" },
  { key: "phone", label: "Телефон" },
];

const SupplierEditModal = ({
  open,
  initialValues,
  initialVisibleFields,
  userAccountPhone,
  createNewSupplier = false,
  onClose,
  onSave,
}: SupplierEditModalProps) => {
  const [draftSupplierValues, setDraftSupplierValues] = useState<SupplierFieldValues>(initialValues);
  const [draftVisibleFields, setDraftVisibleFields] = useState<SupplierFieldKey[]>(initialVisibleFields);
  const [draggedFieldKey, setDraggedFieldKey] = useState<SupplierFieldKey | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupNotice, setLookupNotice] = useState("");
  const [lookupOptions, setLookupOptions] = useState<OrganisationLookup[] | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const readDraftFromInputs = (): SupplierFieldValues => {
    const next = { ...draftSupplierValues };
    const root = formRef.current;
    if (!root) return next;
    root.querySelectorAll<HTMLInputElement>("input[data-supplier-field]").forEach((input) => {
      const field = input.dataset.supplierField as SupplierFieldKey | undefined;
      if (!field) return;
      next[field] = input.value.trim();
    });
    return next;
  };

  useEffect(() => {
    if (!open) return;
    const accountPhone = userAccountPhone?.trim() ?? "";
    const nextValues: SupplierFieldValues = { ...initialValues };
    if (accountPhone && !nextValues.phone.trim()) {
      nextValues.phone = accountPhone;
    }
    setDraftSupplierValues(nextValues);
    setDraftVisibleFields(initialVisibleFields);
    setSaveError("");
    setIsSaving(false);
    setIsLookingUp(false);
    setLookupNotice("");
    setLookupOptions(null);
  }, [open, initialValues, initialVisibleFields, userAccountPhone]);

  const syncFieldMembership = (field: SupplierFieldKey, shouldBeVisible: boolean) => {
    setDraftVisibleFields((prev) => {
      if (shouldBeVisible) {
        if (prev.includes(field)) return prev;
        return [...prev, field];
      }
      return prev.filter((item) => item !== field);
    });
  };

  const applyFieldValue = (field: SupplierFieldKey, nextRawValue: string, trim = false) => {
    const nextValue = trim ? nextRawValue.trim() : nextRawValue;
    setDraftSupplierValues((prev) => ({
      ...prev,
      [field]: nextValue,
    }));
    if (trim && !nextValue) {
      syncFieldMembership(field, false);
    }
  };

  /** В «Видимые» только если поле заполнено (кнопка + и перетаскивание). */
  const moveToVisible = (field: SupplierFieldKey) => {
    const isEdited = Boolean(draftSupplierValues[field]?.trim());
    if (!isEdited) return;
    syncFieldMembership(field, true);
  };

  /** Из «Видимых» можно убрать даже пустое поле (кнопка − и перетаскивание влево). */
  const moveToAvailable = (field: SupplierFieldKey) => {
    syncFieldMembership(field, false);
  };

  const applyOrganisation = (organisation: OrganisationLookup) => {
    setDraftSupplierValues((prev) => ({
      ...prev,
      title: organisation.title ?? prev.title,
      inn: organisation.inn ?? prev.inn,
      kpp: organisation.kpp ?? prev.kpp,
      orgn: organisation.orgn ?? prev.orgn,
      address: organisation.address ?? prev.address,
      phone: organisation.phone ?? prev.phone,
    }));
    setLookupOptions(null);
    setLookupNotice("");
  };

  const checkOrganisation = () => {
    void (async () => {
      await waitForFieldCommit();
      const values = readDraftFromInputs();
      const inn = values.inn.trim();
      const title = values.title.trim();
      if (!inn && !title) {
        setLookupNotice("Укажите ИНН или название организации");
        return;
      }

      const accessToken = localStorage.getItem("access_token");
      if (!accessToken) {
        setLookupNotice("Произошла ошибка");
        return;
      }

      const params = new URLSearchParams();
      if (inn) {
        params.set("inn", inn);
      } else {
        params.set("org", title);
      }

      setIsLookingUp(true);
      setSaveError("");
      try {
        const organisations = await apiJson<OrganisationLookup[]>(
          `/v1/suppliers/search?${params.toString()}`,
          { accessToken },
        );
        if (organisations.length === 0) {
          setLookupNotice("Организация не найдена");
          return;
        }
        if (organisations.length === 1) {
          applyOrganisation(organisations[0]);
          return;
        }
        setLookupOptions(organisations);
      } catch (error) {
        setLookupNotice(toApiError(error, "Не удалось проверить организацию").detail || "Не удалось проверить организацию");
      } finally {
        setIsLookingUp(false);
      }
    })();
  };

  const moveField = (field: SupplierFieldKey, destination: "left" | "right") => {
    if (destination === "right") {
      moveToVisible(field);
    } else {
      moveToAvailable(field);
    }
  };

  const leftSectionFields = SUPPLIER_FIELD_DESCRIPTORS
    .filter((descriptor) => !draftVisibleFields.includes(descriptor.key))
    .sort((a, b) => {
      const aFilled = Boolean(draftSupplierValues[a.key]?.trim());
      const bFilled = Boolean(draftSupplierValues[b.key]?.trim());
      if (aFilled === bFilled) return 0;
      return aFilled ? -1 : 1;
    });
  const rightSectionFields = SUPPLIER_FIELD_DESCRIPTORS.filter((descriptor) => draftVisibleFields.includes(descriptor.key));

  const renderEditableFieldBlock = (field: SupplierFieldKey, section: "available" | "visible") => {
    const value = draftSupplierValues[field] ?? "";
    const isEdited = Boolean(value.trim());
    return (
      <div
        key={field}
        draggable={isEdited}
        onDragStart={() => setDraggedFieldKey(field)}
        onDragEnd={() => setDraggedFieldKey(null)}
        className="flex items-center gap-2"
      >
        <div
          className={`min-w-0 flex-1 rounded-xl border px-1 pt-1 ${isEdited ? "cursor-grab border-y-hover/40 bg-b-second/80 active:cursor-grabbing" : "border-y-hover/15 bg-b-second/40"}`}
        >
          <div className="mb-1 flex justify-end">
            <span className="text-xs text-w-second">{SUPPLIER_DEFAULT_LABELS[field]}</span>
          </div>
          <input
            type="text"
            data-supplier-field={field}
            value={value}
            onChange={(event) => applyFieldValue(field, event.target.value)}
            onBlur={(event) => applyFieldValue(field, event.target.value, true)}
            className={`h-7 w-full rounded-md border border-transparent bg-transparent px-4 text-sm leading-5 outline-none ${isEdited ? "text-w-first" : "text-w-second"}`}
          />
        </div>
        {section === "available" && isEdited ? (
          <button
            type="button"
            aria-label="Показать на карточке услуги"
            title="В видимые параметры"
            onMouseDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              moveToVisible(field);
            }}
            className="flex size-7 shrink-0 cursor-pointer items-center justify-center self-center rounded-md border border-emerald-500/70 text-lg font-semibold leading-none text-emerald-400 hover:bg-emerald-500/15"
          >
            +
          </button>
        ) : null}
        {section === "visible" ? (
          <button
            type="button"
            aria-label="Убрать из видимых параметров"
            title="В доступные параметры"
            onMouseDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              moveToAvailable(field);
            }}
            className="flex size-7 shrink-0 cursor-pointer items-center justify-center self-center rounded-md border border-red-500/70 text-lg font-semibold leading-none text-red-400 hover:bg-red-500/15"
          >
            −
          </button>
        ) : null}
      </div>
    );
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-250 overflow-y-auto bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Редактирование параметров исполнителя"
      onClick={onClose}
    >
      <div
        ref={formRef}
        className="mx-auto my-8 w-full max-w-4xl rounded-2xl border border-y-hover/40 bg-b-first p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h3 className="text-xl font-semibold text-w-first text-center">Редактирование параметров исполнителя</h3>
        <p className="mt-2 text-xs text-w-second text-center">Видимые параметры видны на всех ваших услугах одинаково</p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <section
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => {
              if (!draggedFieldKey) return;
              moveField(draggedFieldKey, "left");
            }}
            className="min-h-64 rounded-xl border border-y-hover/30 bg-b-second/30 p-4"
          >
            <p className="mb-3 flex items-center justify-center gap-1.5 text-xs font-medium text-w-first">
              <EyeOff className="size-3.5 text-w-second" aria-hidden />
              Доступные параметры
            </p>
            <div className="grid gap-3">
              {leftSectionFields.map((descriptor) => renderEditableFieldBlock(descriptor.key, "available"))}
            </div>
          </section>
          <section
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => {
              if (!draggedFieldKey) return;
              moveField(draggedFieldKey, "right");
            }}
            className="min-h-64 rounded-xl border border-y-hover/30 bg-b-second/30 p-4"
          >
            <p className="mb-3 flex items-center justify-center gap-1.5 text-xs font-medium text-w-first">
              <Eye className="size-3.5 text-y-first" aria-hidden />
              Видимые параметры
            </p>
            <div className="grid gap-3">
              {rightSectionFields.map((descriptor) => renderEditableFieldBlock(descriptor.key, "visible"))}
            </div>
          </section>
        </div>
        {saveError ? (
          <p className="mt-4 text-center text-sm text-red-400">{saveError}</p>
        ) : null}
        <div className="mt-6 flex flex-col items-center gap-3">
          <button
            type="button"
            disabled={isSaving || isLookingUp}
            onClick={checkOrganisation}
            className="rounded-md border border-y-hover/40 px-5 py-2 text-sm font-medium text-w-first hover:bg-b-second disabled:opacity-60"
          >
            {isLookingUp ? "Проверяем…" : "Проверить организацию"}
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => {
              void (async () => {
                await waitForFieldCommit();
                const values = readDraftFromInputs();
                if (createNewSupplier && !values.title.trim()) {
                  setSaveError("Укажите название исполнителя");
                  return;
                }

                setIsSaving(true);
                setSaveError("");
                try {
                  let createdSupplierId: number | undefined;
                  if (createNewSupplier) {
                    const accessToken = localStorage.getItem("access_token");
                    if (!accessToken) {
                      throw new Error("Произошла ошибка");
                    }
                    createdSupplierId = await apiJson<number>("/v1/suppliers", {
                      method: "POST",
                      accessToken,
                      body: supplierToApiBody(values, draftVisibleFields),
                    });
                  }
                  onSave({
                    values,
                    visibleFields: draftVisibleFields,
                    createdSupplierId,
                  });
                  onClose();
                } catch (error) {
                  setSaveError(toApiError(error, "Произошла ошибка").detail || "Произошла ошибка");
                } finally {
                  setIsSaving(false);
                }
              })();
            }}
            className="rounded-md border border-y-hover/40 px-5 py-2 text-sm font-medium text-w-first hover:bg-b-second disabled:opacity-60"
          >
            {isSaving ? "Сохранение…" : "Сохранить"}
          </button>
        </div>
        {lookupNotice ? (
          <div
            className="fixed inset-0 z-[400] flex items-center justify-center bg-black/85 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Проверка организации"
            onClick={() => setLookupNotice("")}
          >
            <div
              className="w-full max-w-md rounded-2xl border border-y-hover/40 bg-b-first p-6 shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <p className="text-center text-sm text-w-first">{lookupNotice}</p>
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={() => setLookupNotice("")}
                  className="rounded-md border border-y-hover/40 px-5 py-2 text-sm font-medium text-w-first hover:bg-b-second"
                >
                  Закрыть
                </button>
              </div>
            </div>
          </div>
        ) : null}
        {lookupOptions ? (
          <div
            className="fixed inset-0 z-[400] flex items-center justify-center bg-black/85 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Выбор организации"
            onClick={() => setLookupOptions(null)}
          >
            <div
              className="max-h-[80vh] w-full max-w-4xl overflow-auto rounded-2xl border border-y-hover/40 bg-b-first p-6 shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <h3 className="text-center text-xl font-semibold text-w-first">Выберите организацию</h3>
              <table className="mt-4 w-full border-collapse text-left text-sm text-w-first">
                <thead>
                  <tr className="border-b border-y-hover/30 text-w-second">
                    {LOOKUP_COLUMNS.map((column) => (
                      <th key={column.key} className="px-2 py-2 font-medium">{column.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {lookupOptions.map((organisation, index) => (
                    <tr
                      key={`${organisation.inn ?? "org"}-${index}`}
                      className="cursor-pointer border-b border-y-hover/15 hover:bg-b-second"
                      onClick={() => applyOrganisation(organisation)}
                    >
                      {LOOKUP_COLUMNS.map((column) => (
                        <td key={column.key} className="px-2 py-2 align-top">{organisation[column.key] || "—"}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default SupplierEditModal;
