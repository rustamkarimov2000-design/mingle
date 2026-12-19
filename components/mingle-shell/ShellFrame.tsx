"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import ShellHeader from "./ShellHeader";
import ShellSidebar from "./ShellSidebar";
import ShellBottomNav from "./ShellBottomNav";
import { useShellData, type ShellData } from "./useShellData";

export interface ShellFrameProps {
  children: React.ReactNode;
  layout?: "default" | "immersive";
  /** Только для страницы предпросмотра: подставить адрес и данные вручную */
  pathnameOverride?: string;
  dataOverride?: ShellData;
}

/**
 * Каркас: шапка сверху, боковое меню слева (компьютер), нижняя панель (телефон).
 * layout="immersive": шапка и контент на весь экран, без бокового меню и нижней панели.
 */
export default function ShellFrame({ children, layout = "default", pathnameOverride, dataOverride }: ShellFrameProps) {
  const realPathname = usePathname();
  const live = useShellData();
  const pathname = pathnameOverride ?? realPathname ?? "/";
  const data = dataOverride ?? live;

  if (layout === "immersive") {
    return (
      <div className="min-h-dvh bg-[color:var(--mingle-background)] text-[color:var(--mingle-text-primary)]">
        <ShellHeader data={data} />
        <main className="h-[calc(100dvh-var(--mingle-header-height))]">{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[color:var(--mingle-background)] text-[color:var(--mingle-text-primary)]">
      <ShellHeader data={data} />
      <div className="mx-auto flex w-full max-w-[1280px] items-start gap-6 px-4 py-5 sm:px-6 sm:py-6">
        <aside className="sticky top-[calc(var(--mingle-header-height)+24px)] hidden w-64 shrink-0 lg:block">
          <ShellSidebar pathname={pathname} data={data} />
        </aside>
        <main className={cn("min-w-0 flex-1", "pb-[var(--mingle-bottom-nav-total)] lg:pb-0")}>{children}</main>
      </div>
      <ShellBottomNav pathname={pathname} />
    </div>
  );
}