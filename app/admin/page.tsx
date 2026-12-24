"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button, buttonVariants, Chip } from "@/components/mingle-ui";

interface AdminUser {
  id: string;
  name: string | null;
  city: string | null;
  avatar_url?: string | null;
  avatar?: string | null;
  last_seen: string | null;
  is_banned: boolean;
  is_admin: boolean;
}

interface Stats {
  users: number;
  banned: number;
  activeToday: number;
  events: number;
  upcomingEvents: number;
  posts: number;
  matches: number;
  pendingReports: number;
  totalReports: number;
  pendingVerifications: number;
}

type UserFilter = "all" | "banned";

const PAGE_SIZE = 30;

function formatLastSeen(value: string | null) {
  if (!value) return "давно";
  const d = new Date(value);
  return (
    d.toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" }) +
    " " +
    d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })
  );
}

export default function AdminPage() {
  const router = useRouter();
  const supabase = createClient();

  const [isLoading, setIsLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [myId, setMyId] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [filter, setFilter] = useState<UserFilter>("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const countOf = async (table: string, apply?: (q: any) => any) => {
    let q: any = supabase.from(table).select("id", { count: "exact", head: true });
    if (apply) q = apply(q);
    const { count } = await q;
    return count || 0;
  };

  const loadStats = async () => {
    const now = new Date();
    const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();

    const [
      users,
      banned,
      activeToday,
      events,
      upcomingEvents,
      posts,
      matches,
      pendingReports,
      totalReports,
      pendingVerifications,
    ] = await Promise.all([
      countOf("profiles"),
      countOf("profiles", (q) => q.eq("is_banned", true)),
      countOf("profiles", (q) => q.gte("last_seen", dayAgo)),
      countOf("events"),
      countOf("events", (q) => q.gte("event_date", now.toISOString())),
      countOf("posts"),
      countOf("matches"),
      countOf("reports", (q) => q.eq("status", "pending")),
      countOf("reports"),
      countOf("verification_requests", (q) => q.eq("status", "pending")),
    ]);

    setStats({
      users,
      banned,
      activeToday,
      events,
      upcomingEvents,
      posts,
      matches,
      pendingReports,
      totalReports,
      pendingVerifications,
    });
  };

  const loadUsers = useCallback(
    async (reset: boolean, offset: number) => {
      setIsLoadingUsers(true);

      let query = supabase
        .from("profiles")
        .select("id, name, city, avatar_url, avatar, last_seen, is_banned, is_admin")
        .order("last_seen", { ascending: false, nullsFirst: false })
        .range(offset, offset + PAGE_SIZE - 1);

      if (filter === "banned") query = query.eq("is_banned", true);
      if (search.trim()) query = query.ilike("name", "%" + search.trim() + "%");

      const { data, error } = await query;

      if (error) {
        console.error("Ошибка загрузки пользователей:", error);
        setIsLoadingUsers(false);
        return;
      }

      const rows = (data || []) as AdminUser[];
      setUsers((prev) => (reset ? rows : [...prev, ...rows]));
      setHasMore(rows.length === PAGE_SIZE);
      setIsLoadingUsers(false);
    },
    [filter, search]
  );

  useEffect(() => {
    const init = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/auth/login");
        return;
      }

      setMyId(user.id);

      const { data: me } = await supabase
        .from("profiles")
        .select("is_admin")
        .eq("id", user.id)
        .single();

      if (!me?.is_admin) {
        setIsAdmin(false);
        setIsLoading(false);
        return;
      }

      setIsAdmin(true);
      await loadStats();
      setIsLoading(false);
    };

    init();
  }, []);

  useEffect(() => {
    if (isAdmin) loadUsers(true, 0);
  }, [isAdmin, loadUsers]);

  const handleToggleBan = async (u: AdminUser) => {
    if (u.id === myId) {
      alert("Нельзя заблокировать самого себя.");
      return;
    }

    const willBan = !u.is_banned;

    if (
      !confirm(
        willBan
          ? "Заблокировать " +
              (u.name || "пользователя") +
              "? Он исчезнет из ленты, поиска, мэтчей и лайков у всех."
          : "Разблокировать " + (u.name || "пользователя") + "?"
      )
    ) {
      return;
    }

    setBusyId(u.id);

    const { data, error } = await supabase
      .from("profiles")
      .update({ is_banned: willBan })
      .eq("id", u.id)
      .select("id");

    setBusyId(null);

    if (error) {
      alert("Не удалось изменить статус: " + error.message);
      return;
    }

    if (!data || data.length === 0) {
      alert("Статус не изменился — вероятно, нет прав (RLS-политика для администраторов).");
      return;
    }

    setUsers((prev) =>
      filter === "banned" && !willBan
        ? prev.filter((x) => x.id !== u.id)
        : prev.map((x) => (x.id === u.id ? { ...x, is_banned: willBan } : x))
    );

    setStats((prev) =>
      prev ? { ...prev, banned: Math.max(0, prev.banned + (willBan ? 1 : -1)) } : prev
    );
  };

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-6" aria-busy="true" aria-label="Загрузка админки">
        <div className="h-9 w-48 animate-pulse rounded-[var(--mingle-radius-md)] bg-[color:var(--mingle-surface)]" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-[var(--mingle-radius-xl)] bg-[color:var(--mingle-surface)]"
            />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-[var(--mingle-radius-xl)] bg-[color:var(--mingle-surface)]" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto flex w-full max-w-md items-center justify-center py-12">
        <div className="w-full space-y-4 rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] p-8 text-center">
          <p className="text-base font-bold text-[color:var(--mingle-text-primary)]">
            Доступ только для администраторов
          </p>
          <p className="text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
            У вашего аккаунта нет прав для просмотра этого раздела.
          </p>
          <Link href="/" className={buttonVariants({ variant: "secondary", size: "sm" })}>
            ← На главную
          </Link>
        </div>
      </div>
    );
  }

  const cards: { label: string; value: number | string; hint?: string; href?: string; accent?: boolean }[] = stats
    ? [
        { label: "Пользователей", value: stats.users, hint: "активных за сутки: " + stats.activeToday },
        { label: "Заблокировано", value: stats.banned },
        { label: "События", value: stats.events, hint: "предстоящих: " + stats.upcomingEvents },
        { label: "Посты", value: stats.posts },
        { label: "Мэтчи", value: stats.matches },
        {
          label: "Жалобы",
          value: stats.pendingReports,
          hint: "ожидают · всего " + stats.totalReports,
          href: "/admin/reports",
          accent: stats.pendingReports > 0,
        },
        {
          label: "Проверка фото",
          value: stats.pendingVerifications,
          hint: "ожидают проверки",
          href: "/admin/verifications",
          accent: stats.pendingVerifications > 0,
        },
      ]
    : [];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 pb-8">
      {/* Заголовок и быстрые ссылки */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[color:var(--mingle-text-primary)]">
            Админка
          </h1>
          <p className="mt-1 text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
            Статистика, модерация и управление пользователями
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/verifications"
            className={buttonVariants({ variant: "secondary", size: "sm" })}
          >
            Проверка фото →
          </Link>
          <Link
            href="/admin/reports"
            className={buttonVariants({ variant: "secondary", size: "sm" })}
          >
            Жалобы →
          </Link>
        </div>
      </div>

      {/* Счётчики */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {cards.map((c) => {
          const body = (
            <div
              className={
                "h-full rounded-[var(--mingle-radius-xl)] border p-4 sm:p-5 " +
                (c.accent
                  ? "border-pink-300 bg-pink-50 dark:border-pink-800/60 dark:bg-pink-950/30"
                  : "border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)]") +
                (c.href
                  ? " cursor-pointer transition-colors hover:border-[color:var(--mingle-border-strong)]"
                  : "")
              }
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[color:var(--mingle-text-secondary)]">
                {c.label}
              </p>
              <p
                className={
                  "mt-1 text-3xl font-bold " +
                  (c.accent
                    ? "text-[color:var(--mingle-accent)]"
                    : "text-[color:var(--mingle-text-primary)]")
                }
              >
                {c.value}
              </p>
              {c.hint && (
                <p className="mt-1 text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
                  {c.hint}
                </p>
              )}
            </div>
          );

          return c.href ? (
            <Link key={c.label} href={c.href}>
              {body}
            </Link>
          ) : (
            <div key={c.label}>{body}</div>
          );
        })}
      </div>

      {/* Пользователи */}
      <section className="space-y-4 rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="text-base font-semibold text-[color:var(--mingle-text-primary)]">
            Пользователи
          </h2>

          <div className="flex items-center gap-2">
            {(["all", "banned"] as UserFilter[]).map((f) => (
              <Chip
                key={f}
                size="sm"
                selected={filter === f}
                onClick={() => setFilter(f)}
              >
                {f === "all" ? "Все" : "Заблокированные"}
              </Chip>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(searchInput);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Поиск по имени…"
            className="flex-1 rounded-[var(--mingle-radius-lg)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-background)] px-4 py-2.5 text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-primary)] placeholder:text-[color:var(--mingle-text-secondary)] focus-visible:border-[color:var(--mingle-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--mingle-accent)]/20"
          />
          <Button type="submit" size="md">
            Найти
          </Button>
        </form>

        <div className="divide-y divide-[color:var(--mingle-border)]">
          {users.length === 0 && !isLoadingUsers ? (
            <p className="py-8 text-center text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
              Никого не найдено
            </p>
          ) : (
            users.map((u) => {
              const avatar = u.avatar_url || u.avatar;
              const isMe = u.id === myId;

              return (
                <div key={u.id} className="flex items-center gap-3 py-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-pink-500/15 to-purple-500/15 text-xs font-bold uppercase text-[color:var(--mingle-text-primary)]">
                    {avatar ? (
                      <img src={avatar} alt="" className="h-full w-full object-cover" />
                    ) : (
                      (u.name || "??").slice(0, 2)
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[length:var(--mingle-text-14)] font-semibold text-[color:var(--mingle-text-primary)]">
                        {u.name || "Без имени"}
                      </span>
                      {u.is_admin && (
                        <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                          админ
                        </span>
                      )}
                      {u.is_banned && (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                          заблокирован
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
                      {u.city ? u.city + " · " : ""}был(а): {formatLastSeen(u.last_seen)}
                    </p>
                  </div>

                  {!isMe && (
                    <button
                      type="button"
                      onClick={() => handleToggleBan(u)}
                      disabled={busyId === u.id}
                      className={
                        "shrink-0 cursor-pointer rounded-[var(--mingle-radius-md)] px-3 py-1.5 text-[length:var(--mingle-text-13)] font-semibold transition disabled:opacity-50 " +
                        (u.is_banned
                          ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-950/80"
                          : "bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-950/80")
                      }
                    >
                      {busyId === u.id ? "…" : u.is_banned ? "Разблокировать" : "Заблокировать"}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        {isLoadingUsers && (
          <p className="animate-pulse py-2 text-center text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
            Загрузка…
          </p>
        )}

        {hasMore && !isLoadingUsers && (
          <Button
            variant="secondary"
            size="md"
            className="w-full"
            onClick={() => loadUsers(false, users.length)}
          >
            Показать ещё
          </Button>
        )}
      </section>
    </div>
  );
}