"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";
import { Badge, Icon } from "@/components/mingle-ui";
import { NAV_ITEMS, isNavItemActive } from "@/lib/nav";
import type { ShellData } from "./useShellData";

/** Боковое меню для компьютера (с 1024 px). На телефоне вместо него нижняя панель. */
export default function ShellSidebar({ pathname, data }: { pathname: string; data: ShellData }) {
  const items = NAV_ITEMS.filter((item) => !item.adminOnly || data.user?.isAdmin);

  return (
    <nav
      aria-label="Основное меню"
      className="rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] p-2 shadow-[shadow:var(--mingle-shadow-xs)]"
    >
      <ul className="flex flex-col gap-1">
        {items.map((item) => {
          const active = isNavItemActive(pathname, item);
          const likes = item.badge === "likes" ? data.counts.likes : 0;
          return (
            <li key={item.key}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[var(--mingle-control-height)] items-center gap-3 rounded-[var(--mingle-radius-md)] px-4",
                  "text-[length:var(--mingle-text-15)] transition-colors duration-[var(--mingle-duration-fast)]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--mingle-focus-ring)]",
                  active
                    ? "bg-[color:var(--mingle-nav-active-bg)] font-semibold text-[color:var(--mingle-nav-active-text)]"
                    : "font-medium text-[color:var(--mingle-text-secondary)] hover:bg-[color:var(--mingle-surface-hover)] hover:text-[color:var(--mingle-text-primary)]"
                )}
              >
                <Icon name={item.icon} size={22} strokeWidth={active ? 2.25 : 2} />
                <span className="flex-1">{item.label}</span>
                <Badge count={likes} variant="notification" />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}