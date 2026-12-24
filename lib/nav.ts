import type { IconName } from "@/components/mingle-ui/Icon";

/* =====================================================================
   ЕДИНЫЙ ИСТОЧНИК пунктов меню Mingle 2.0.
   Шапка, боковое меню и нижняя панель на телефоне берут пункты отсюда.
   ===================================================================== */

export interface NavItem {
  key: string;
  label: string;
  /** Короткая подпись для нижней панели телефона (если отличается) */
  shortLabel?: string;
  href: string;
  icon: IconName;
  /** Пункт подсвечивается, если адрес страницы совпадает с одним из этих */
  exact: string[];
  /** ...или начинается с одного из этих */
  prefix?: string[];
  /** Какой счётчик показывать рядом */
  badge?: "likes";
  adminOnly?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { key: "home", label: "Главная", href: "/", icon: "home", exact: ["/"] },
  { key: "discover", label: "Знакомиться", shortLabel: "Знакомства", href: "/discover", icon: "discover", exact: [], prefix: ["/discover"] },
  { key: "matches", label: "Мэтчи", href: "/matches", icon: "matches", exact: [], prefix: ["/matches"] },
  { key: "likes", label: "Лайки", href: "/likes", icon: "likes", exact: [], prefix: ["/likes"], badge: "likes" },
  { key: "people", label: "Поиск", href: "/people", icon: "people", exact: [], prefix: ["/people"] },
  { key: "events", label: "События", href: "/events", icon: "events", exact: [], prefix: ["/events"] },
  { key: "messages", label: "Сообщения", href: "/messages", icon: "messages", exact: [], prefix: ["/messages"] },
  // /profile/<id> — чужие профили, поэтому «Мой профиль» подсвечивается только на этих адресах
  { key: "profile", label: "Мой профиль", shortLabel: "Профиль", href: "/profile", icon: "profile", exact: ["/profile", "/profile/edit", "/profile/verify"] },
  { key: "admin", label: "Админка", href: "/admin", icon: "admin", exact: [], prefix: ["/admin"], adminOnly: true },
];

/** Нижняя панель на телефоне (5 пунктов) */
export const BOTTOM_NAV_KEYS = ["home", "discover", "matches", "messages", "profile"];

/** Пункты, которых нет в нижней панели: на телефоне они лежат в меню под аватаром */
export const MORE_NAV_KEYS = ["likes", "people", "events", "admin"];

export function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (item.exact.includes(pathname)) return true;
  return (item.prefix || []).some((p) => pathname === p || pathname.startsWith(p + "/"));
}

/* =====================================================================
   НА КАКИХ СТРАНИЦАХ ВКЛЮЧЕНА НОВАЯ ОБОЛОЧКА.
   Список пуст: пока ни одна страница не переехала, сайт выглядит как раньше.
   Страница добавляется сюда в том же коммите, в котором из неё убирают
   собственную шапку (так не бывает двойных шапок).
   Страницы входа (/auth), /api и все не перечисленные адреса оболочку
   не получают никогда.
   ===================================================================== */

export interface ShellRoute {
  /** Адрес страницы, например "/events" */
  path: string;
  /** true — включая вложенные страницы (/admin, /admin/reports ...) */
  prefix?: boolean;
  /** immersive — на весь экран без бокового меню и нижней панели (чат, «Знакомиться») */
  layout?: "default" | "immersive";
}

export const SHELL_ROUTES: ShellRoute[] = [
  { path: "/events" },
  { path: "/people" },
  { path: "/matches" },
  { path: "/likes" },
  { path: "/notifications" },
  { path: "/profile" },
  { path: "/profile/edit" },
  { path: "/profile/verify" },
  { path: "/messages" },
  { path: "/discover" },
  // Следующие страницы добавляем по одной, в том же коммите, где из них убирают свою шапку.
];

export function getShellRoute(pathname: string | null): ShellRoute | null {
  if (!pathname) return null;
  return (
    SHELL_ROUTES.find((r) => (r.prefix ? pathname === r.path || pathname.startsWith(r.path + "/") : pathname === r.path)) ||
    null
  );
}

/** Показывать переключатель темы в шапке. Включим, когда все страницы будут проверены в обеих темах. */
export const SHOW_THEME_TOGGLE = false;