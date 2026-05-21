import type { Metadata } from "next";

export const SITE_NAME = "ShipGo";

export const SITE_KEYWORDS = [
  "ShipGo",
  "услуги для судов",
  "обслуживание судов",
  "ремонт судов",
  "морские услуги",
  "судоремонт",
  "каталог морских услуг",
];

const DEFAULT_DESCRIPTION =
  "ShipGo — каталог услуг по обслуживанию и ремонту судов. Найдите поставщиков, сравните предложения и свяжитесь напрямую.";

/** Публичный URL сайта для canonical, Open Graph и sitemap. */
export function getSiteUrl(): string {
  const fromEnv =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.SITE_URL?.trim();
  if (fromEnv) {
    return fromEnv.replace(/\/$/, "");
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3000";
}

export function absoluteUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${getSiteUrl()}${normalized}`;
}

export function buildOpenGraph(
  title: string,
  description: string,
  path = "/",
): Metadata["openGraph"] {
  return {
    type: "website",
    locale: "ru_RU",
    url: absoluteUrl(path),
    siteName: SITE_NAME,
    title,
    description,
    images: [
      {
        url: absoluteUrl("/logo/ShipGo2.png"),
        alt: SITE_NAME,
      },
    ],
  };
}

export function buildTwitter(
  title: string,
  description: string,
): Metadata["twitter"] {
  return {
    card: "summary_large_image",
    title,
    description,
    images: [absoluteUrl("/logo/ShipGo2.png")],
  };
}

export const rootPageMetadata: Pick<
  Metadata,
  "title" | "description" | "keywords" | "openGraph" | "twitter" | "alternates"
> = {
  title: {
    default: `${SITE_NAME} | Услуги по обслуживанию судов`,
    template: `%s | ${SITE_NAME}`,
  },
  description: DEFAULT_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  alternates: {
    canonical: "/",
  },
  openGraph: buildOpenGraph(
    `${SITE_NAME} | Услуги по обслуживанию судов`,
    DEFAULT_DESCRIPTION,
    "/",
  ),
  twitter: buildTwitter(
    `${SITE_NAME} | Услуги по обслуживанию судов`,
    DEFAULT_DESCRIPTION,
  ),
};

export const noIndexRobots: Metadata["robots"] = {
  index: false,
  follow: false,
  googleBot: { index: false, follow: false },
};
