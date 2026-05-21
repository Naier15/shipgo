import type { Metadata } from "next";
import { buildOpenGraph, buildTwitter, SITE_NAME } from "@/lib/site";

const title = "О проекте и обратная связь";
const description =
  "Узнайте больше о ShipGo и свяжитесь с администрацией: вопросы, предложения и сообщения о проблемах на сайте.";

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: "/about",
  },
  openGraph: buildOpenGraph(`${title} | ${SITE_NAME}`, description, "/about"),
  twitter: buildTwitter(`${title} | ${SITE_NAME}`, description),
};

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
