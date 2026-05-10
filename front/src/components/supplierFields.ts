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
  { key: "comment", label: "Комментарий" },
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
    comment: emptyToNull(values.comment),
  };
}
