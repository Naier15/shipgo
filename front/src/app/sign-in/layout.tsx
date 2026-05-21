import type { Metadata } from "next";
import { noIndexRobots } from "@/lib/site";

export const metadata: Metadata = {
  title: "Вход в аккаунт",
  description: "Вход в личный кабинет ShipGo.",
  robots: noIndexRobots,
};

export default function SignInLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
