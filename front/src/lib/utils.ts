import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Для href="tel:..." — только цифры и ведущий + */
export function telHref(phone: string): string {
  return phone.replace(/[^\d+]/g, "")
}
