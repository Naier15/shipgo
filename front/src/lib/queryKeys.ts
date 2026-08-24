export const queryKeys = {
  userProfile: (userId: number) => ["user-profile", userId] as const,
  servicesMine: (userId: number) => ["services", "mine", userId] as const,
  servicesList: (search: string, categoryKey: string) => ["services", search, categoryKey] as const,
  service: (id: string) => ["service", id] as const,
  suppliersMe: (userId: number) => ["suppliers", "me", userId] as const,
  suppliersTitles: () => ["suppliers", "titles"] as const,
  categories: () => ["categories"] as const,
};
