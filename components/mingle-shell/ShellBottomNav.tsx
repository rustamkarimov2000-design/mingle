"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/mingle-ui";
import { BOTTOM_NAV_KEYS, NAV_ITEMS, isNavItemActive } from "@/lib/nav";

/** Нижняя панель на телефоне (до 1024 px): 64px плюс отступ под «чёлку» и полоску iPhone. */
export default function ShellBottomNav({ pathname }: { pathname: string }) {
  const items = BOTTOM_NAV_KEYS.map((key) => NAV_ITEMS.find((i) => i.key === key)).filter(
    (i): i is (typeof NAV_ITEMS)[number] => Boolean(i)
  );

  return (
    <nav
      aria-label="Быстрое меню"
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 lg:hidden",
        "border-t border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)]",
        "h-[var(--mingle-bottom-nav-total)] pb-[env(safe-area-inset-bottom,0px)]"
      )}
    >
      <ul className="mx-auto flex h-full max-w-xl items-stretch">
        {items.map((item) => {
          const active = isNavItemActive(pathname, item);
          return (
            <li key={item.key} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-full min-h-[var(--mingle-touch-min)] flex-col items-center justify-center gap-0.5",
                  "text-[length:var(--mingle-text-12)] font-semibold transition-colors duration-[var(--mingle-duration-fast)]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[color:var(--mingle-focus-ring)]",
                  active
                    ? "text-[color:var(--mingle-nav-active-text)]"
                    : "text-[color:var(--mingle-text-secondary)] active:text-[color:var(--mingle-text-primary)]"
                )}
              >
                <Icon name={item.icon} size={24} strokeWidth={active ? 2.4 : 2} />
                <span className="max-w-full truncate px-1">{item.shortLabel ?? item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}