"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { getShellRoute } from "@/lib/nav";
import ShellFrame from "./ShellFrame";

/**
 * Подключается один раз в app/layout.tsx (на этапе B3).
 * Оболочку получают ТОЛЬКО страницы из SHELL_ROUTES (lib/nav.ts).
 * Для всех остальных адресов (/auth, /api, ещё не переехавшие страницы)
 * компонент ничего не добавляет и просто возвращает содержимое страницы.
 */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const route = getShellRoute(pathname);
  if (!route) return <>{children}</>;
  return <ShellFrame layout={route.layout}>{children}</ShellFrame>;
}