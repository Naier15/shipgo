import type { Supplier } from "@/dto/document";

export const SUPPLIER_FIELD_DESCRIPTORS = [
  { key: "title", label: "Название" },
  { key: "inn", label: "ИНН" },
  { key: "kpp", label: "КПП" },
  { key: "orgn", label: "ОГРН" },
  { key: "bank_name", label: "Название банка" },
  { key: "bank_account", label: "Расчетный счет" },
  { key: "bik", label: "БИК" },
  { key: "corr_account", label: "Корреспондентский счет" },
  { key: "address", label: "Адрес" },
  { key: "phone", label: "Телефон" },
  { key: "director", label: "Должность" },
  { key: "license", label: "Лицензия" },
  { key: "comment", label: "Комментарий" },
] as const;

export type SupplierFieldKey = (typeof SUPPLIER_FIELD_DESCRIPTORS)[number]["key"];
export type SupplierFieldValues = Record<SupplierFieldKey, string>;

export function buildSupplierFieldValues(source: Supplier): SupplierFieldValues {
  return {
    title: String(source.title ?? ""),
    inn: source.inn && String(source.inn) !== "0" ? String(source.inn) : "",
    kpp: String(source.kpp ?? ""),
    orgn: String(source.orgn ?? ""),
    bank_name: String(source.bank_name ?? ""),
    bank_account: String(source.bank_account ?? ""),
    bik: String(source.bik ?? ""),
    corr_account: String(source.corr_account ?? ""),
    address: String(source.address ?? ""),
    phone: String(source.phone ?? ""),
    director: String(source.director ?? ""),
    license: String(source.license ?? ""),
    comment: String(source.comment ?? ""),
  };
}

const VISISIBLE_KEYS_ORDER: SupplierFieldKey[] = SUPPLIER_FIELD_DESCRIPTORS.map((descriptor) => descriptor.key);
const VISISIBLE_KEYS_SET = new Set<SupplierFieldKey>(VISISIBLE_KEYS_ORDER);

/** Значение колонки supplier.visibles из API → упорядоченный список ключей. */
export function normalizeSupplierVisibles(raw: unknown): SupplierFieldKey[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const filtered = raw.filter((item): item is SupplierFieldKey => typeof item === "string" && VISISIBLE_KEYS_SET.has(item as SupplierFieldKey));
  return orderVisibleKeys(filtered);
}

/** Единый порядок ключей как в SUPPLIER_FIELD_DESCRIPTORS. */
export function orderVisibleKeys(keys: Iterable<SupplierFieldKey>): SupplierFieldKey[] {
  const set = new Set(keys);
  return VISISIBLE_KEYS_ORDER.filter((key) => set.has(key));
}

export const SUPPLIER_DEFAULT_LABELS: Record<SupplierFieldKey, string> = SUPPLIER_FIELD_DESCRIPTORS.reduce(
  (accumulator, descriptor) => {
    accumulator[descriptor.key] = descriptor.label;
    return accumulator;
  },
  {} as Record<SupplierFieldKey, string>,
);

/** Тело PUT /v1/suppliers/:id (snake_case); пустые строки → null для nullable полей. */
export function supplierValuesToUpdateBody(values: SupplierFieldValues): Record<string, string | null> {
  const emptyToNull = (raw: string): string | null => {
    const t = raw.trim();
    return t.length === 0 ? null : t;
  };
  return {
    title: values.title.trim(),
    inn: emptyToNull(values.inn),
    kpp: emptyToNull(values.kpp),
    orgn: emptyToNull(values.orgn),
    bank_name: emptyToNull(values.bank_name),
    bank_account: emptyToNull(values.bank_account),
    bik: emptyToNull(values.bik),
    corr_account: emptyToNull(values.corr_account),
    address: emptyToNull(values.address),
    phone: emptyToNull(values.phone),
    director: emptyToNull(values.director),
    license: emptyToNull(values.license),
    comment: emptyToNull(values.comment),
  };
}

/** Полное тело PUT /v1/suppliers/:id (поля + visibles). */
export function supplierToApiBody(values: SupplierFieldValues, visibles: SupplierFieldKey[]) {
  return {
    ...supplierValuesToUpdateBody(values),
    visibles: orderVisibleKeys(visibles),
  };
}
