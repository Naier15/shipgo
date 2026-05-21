import type { Metadata } from "next";
import { noIndexRobots } from "@/lib/site";

export const metadata: Metadata = {
  title: "Личный кабинет",
  description: "Управление услугами и настройками аккаунта ShipGo.",
  robots: noIndexRobots,
};

export default function ProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
