import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Склеивает классы и убирает конфликты Tailwind (последний побеждает). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}