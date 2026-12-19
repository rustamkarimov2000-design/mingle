"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export interface ShellUser {
  id: string;
  name: string;
  avatar: string | null;
  isAdmin: boolean;
  isVerified: boolean;
}

export interface ShellCounts {
  /** Непрочитанные уведомления */
  notifications: number;
  /** Все входящие лайки (так же, как счётчик на главной) */
  likes: number;
}

export interface ShellData {
  user: ShellUser | null;
  loading: boolean;
  counts: ShellCounts;
}

const NO_COUNTS: ShellCounts = { notifications: 0, likes: 0 };

/**
 * Данные для шапки и меню: кто вошёл и счётчики.
 * Только чтение. Авторизация и запросы страниц не затрагиваются.
 * Один realtime-канал на пользователя, счётчики пересчитываются не чаще раза в 400 мс.
 */
export function useShellData(): ShellData {
  const supabase = useMemo(() => createClient(), []);
  const [user, setUser] = useState<ShellUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState<ShellCounts>(NO_COUNTS);

  useEffect(() => {
    let cancelled = false;
    let currentId: string | null = null;
    let teardown: (() => void) | null = null;

    const setup = async (userId: string) => {
      teardown?.();
      teardown = null;

      const { data: p } = await supabase
        .from("profiles")
        .select("name, avatar_url, avatar, is_admin, is_verified")
        .eq("id", userId)
        .maybeSingle();
      if (cancelled || currentId !== userId) return;

      setUser({
        id: userId,
        name: p?.name || "Пользователь",
        avatar: p?.avatar_url || p?.avatar || null,
        isAdmin: !!p?.is_admin,
        isVerified: !!p?.is_verified,
      });
      setLoading(false);

      const loadCounts = async () => {
        const [n, l] = await Promise.all([
          supabase
            .from("notifications")
            .select("id", { count: "exact", head: true })
            .eq("user_id", userId)
            .eq("is_read", false),
          supabase.from("likes").select("id", { count: "exact", head: true }).eq("to_user_id", userId),
        ]);
        if (!cancelled && currentId === userId) {
          setCounts({ notifications: n.count || 0, likes: l.count || 0 });
        }
      };
      loadCounts();

      let timer: ReturnType<typeof setTimeout> | undefined;
      const schedule = () => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(loadCounts, 400);
      };

      const channel = supabase
        .channel("shell-counters-" + userId)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "notifications", filter: "user_id=eq." + userId },
          schedule
        )
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "likes", filter: "to_user_id=eq." + userId },
          schedule
        )
        .subscribe();

      // Удалённые лайки realtime не присылает, поэтому пересчёт при возврате на вкладку
      const onVisible = () => {
        if (!document.hidden) schedule();
      };
      document.addEventListener("visibilitychange", onVisible);

      teardown = () => {
        if (timer) clearTimeout(timer);
        document.removeEventListener("visibilitychange", onVisible);
        supabase.removeChannel(channel);
      };
    };

    const handleUserId = (id: string | null) => {
      if (id === currentId) return;
      currentId = id;
      if (id) {
        setup(id);
      } else {
        teardown?.();
        teardown = null;
        setUser(null);
        setCounts(NO_COUNTS);
        setLoading(false);
      }
    };

    supabase.auth.getUser().then(({ data }) => {
      if (!cancelled) handleUserId(data.user?.id ?? null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      // не вызываем запросы прямо внутри колбэка (рекомендация supabase-js)
      setTimeout(() => {
        if (!cancelled) handleUserId(session?.user?.id ?? null);
      }, 0);
    });

    return () => {
      cancelled = true;
      teardown?.();
      sub.subscription.unsubscribe();
    };
  }, [supabase]);

  return { user, loading, counts };
}