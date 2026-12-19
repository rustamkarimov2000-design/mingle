"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { cn } from "@/lib/cn";
import { createClient } from "@/lib/supabase/client";
import {
  Avatar,
  Badge,
  Button,
  buttonVariants,
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownLabel,
  DropdownSeparator,
  DropdownTrigger,
  Icon,
} from "@/components/mingle-ui";
import { MORE_NAV_KEYS, NAV_ITEMS, SHOW_THEME_TOGGLE } from "@/lib/nav";
import type { ShellData } from "./useShellData";

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === "dark";
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={dark ? "Включить светлую тему" : "Включить тёмную тему"}
      onClick={() => setTheme(dark ? "light" : "dark")}
    >
      <Icon name={dark ? "sun" : "moon"} />
    </Button>
  );
}

const iconLink = buttonVariants({ variant: "ghost", size: "icon" });

export default function ShellHeader({ data }: { data: ShellData }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const { user, loading, counts } = data;

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/auth/login");
  };

  const moreItems = MORE_NAV_KEYS.map((key) => NAV_ITEMS.find((i) => i.key === key)).filter(
    (i): i is (typeof NAV_ITEMS)[number] => Boolean(i && (!i.adminOnly || user?.isAdmin))
  );

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)]",
        "pt-[env(safe-area-inset-top,0px)]"
      )}
    >
      <div className="mx-auto flex h-[var(--mingle-header-height)] w-full max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          aria-label="Mingle — на главную"
          className="font-logo inline-flex min-h-[var(--mingle-touch-min)] items-center rounded-[var(--mingle-radius-sm)] text-[length:var(--mingle-text-24)] text-[color:var(--mingle-text-primary)] transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--mingle-focus-ring)]"
        >
          mingle
        </Link>

        <div className="flex items-center gap-1">
          <Link href="/people" aria-label="Поиск людей" className={iconLink}>
            <Icon name="search" />
          </Link>

          {/* На телефоне «Сообщения» есть в нижней панели */}
          <Link href="/messages" aria-label="Сообщения" className={cn(iconLink, "hidden md:inline-flex")}>
            <Icon name="messages" />
          </Link>

          <Link
            href="/notifications"
            aria-label={counts.notifications > 0 ? "Уведомления, непрочитанных: " + counts.notifications : "Уведомления"}
            className={cn(iconLink, "relative")}
          >
            <Icon name="bell" />
            <Badge
              count={counts.notifications}
              variant="notification"
              className="absolute -right-0.5 -top-0.5 ring-2 ring-[color:var(--mingle-surface)]"
            />
          </Link>

          {SHOW_THEME_TOGGLE && <ThemeToggle />}

          {loading ? (
            <span aria-hidden="true" className="ml-1 h-10 w-10 animate-pulse rounded-full bg-[color:var(--mingle-surface-secondary)]" />
          ) : user ? (
            <Dropdown>
              <DropdownTrigger asChild>
                <button
                  type="button"
                  aria-label="Меню профиля"
                  className="ml-1 inline-flex h-11 w-11 items-center justify-center rounded-full transition-transform duration-[var(--mingle-duration-fast)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--mingle-focus-ring)]"
                >
                  <Avatar src={user.avatar} name={user.name} size="md" />
                </button>
              </DropdownTrigger>
              <DropdownContent>
                <DropdownLabel>{user.name}</DropdownLabel>
                <DropdownItem asChild>
                  <Link href="/profile">
                    <Icon name="profile" />
                    Мой профиль
                  </Link>
                </DropdownItem>
                <DropdownItem asChild>
                  <Link href="/profile/edit">
                    <Icon name="edit" />
                    Редактировать профиль
                  </Link>
                </DropdownItem>
                {!user.isVerified && (
                  <DropdownItem asChild>
                    <Link href="/verify">
                      <Icon name="verified" />
                      Подтвердить профиль
                    </Link>
                  </DropdownItem>
                )}

                {/* Пункты, которых нет в нижней панели; на компьютере они в боковом меню */}
                <div className="lg:hidden">
                  <DropdownSeparator />
                  {moreItems.map((item) => (
                    <DropdownItem key={item.key} asChild>
                      <Link href={item.href}>
                        <Icon name={item.icon} />
                        {item.label}
                      </Link>
                    </DropdownItem>
                  ))}
                </div>

                <DropdownSeparator />
                <DropdownItem destructive icon={<Icon name="logout" />} onSelect={handleSignOut}>
                  Выйти
                </DropdownItem>
              </DropdownContent>
            </Dropdown>
          ) : (
            <Link href="/auth/login" className={cn(buttonVariants({ variant: "primary", size: "sm" }), "ml-1")}>
              Войти
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}