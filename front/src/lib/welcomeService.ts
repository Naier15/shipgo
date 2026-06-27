import type { Service } from "@/dto/document";

export const WELCOME_SERVICE_SLUG = "welcome";
export const WELCOME_SERVICE_ID = -1;

/** Префикс storagePath для локальных файлов из public/ (см. Viewer.getSource). */
export const WELCOME_STATIC_LOGO_PATH = "static:/logo/ShipGo2.png";

export const WELCOME_CATEGORY_TITLE = "Услуги специалистов";

export const WELCOME_TITLE = "Добро пожаловать в ShipGo";

export const WELCOME_DESCRIPTION = `Наша платформа объединяет услуги по ремонту и обслуживанию судов. Здесь вы можете быстро найти необходимых специалистов. Для этого воспользуйтесь поиском или выбором категорий.

Если вы хотите стать партнером платформы и размещать собственные услуги, зарегистрируйтесь — вам станет доступен интерфейс по их редактированию.

Если у вас возникли вопросы, предложения или вы обнаружили ошибку, воспользуйтесь разделом «Помощь» в верхней части страницы и отправьте обращение через форму обратной связи.

Желаем вам удобной и продуктивной работы!`;

export const WELCOME_SUPPLIER = {
  title: "ShipGo",
  address: "Владивосток",
  director: "Администратор",
} as const;

export function isWelcomeService(id: string | number): boolean {
  return String(id) === WELCOME_SERVICE_SLUG || Number(id) === WELCOME_SERVICE_ID;
}

export function getServicePagePath(service: Pick<Service, "id">): string {
  if (isWelcomeService(service.id)) {
    return `/service/${WELCOME_SERVICE_SLUG}`;
  }
  return `/service/${service.id}`;
}

export function isDefaultCatalogView(
  searchQuery: string,
  appliedCategoryIds: number[] | null,
): boolean {
  return searchQuery.trim().length === 0 && appliedCategoryIds === null;
}

export function createWelcomeService(): Service {
  return {
    id: WELCOME_SERVICE_ID,
    title: WELCOME_TITLE,
    description: WELCOME_DESCRIPTION,
    category: {
      id: 2,
      title: WELCOME_CATEGORY_TITLE,
    },
    supplier: {
      id: 0,
      title: WELCOME_SUPPLIER.title,
      inn: "",
      phone: "",
      address: WELCOME_SUPPLIER.address,
      director: WELCOME_SUPPLIER.director,
      visibles: ["title", "address", "director"],
    },
    documents: [
      {
        id: WELCOME_SERVICE_ID,
        title: "Логотип",
        type: "image/png",
        size: 0,
        primary: true,
        storagePath: WELCOME_STATIC_LOGO_PATH,
      },
    ],
  };
}
