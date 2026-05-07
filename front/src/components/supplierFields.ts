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
  { key: "director", label: "Директор" },
] as const;

export type SupplierFieldKey = (typeof SUPPLIER_FIELD_DESCRIPTORS)[number]["key"];
export type SupplierFieldValues = Record<SupplierFieldKey, string>;

export const SUPPLIER_DEFAULT_LABELS: Record<SupplierFieldKey, string> = SUPPLIER_FIELD_DESCRIPTORS.reduce(
  (accumulator, descriptor) => {
    accumulator[descriptor.key] = descriptor.label;
    return accumulator;
  },
  {} as Record<SupplierFieldKey, string>,
);
