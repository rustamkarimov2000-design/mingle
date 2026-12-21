"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Badge, Button, Card } from "@/components/mingle-ui";
import { PeopleError } from "@/components/people";
import {
  NotificationItem,
  NotificationsEmpty,
  NotificationsSignedOut,
  NotificationsSkeleton,
} from "@/components/notifications";

interface Notification {
  id: string;
  user_id: string;
  actor_id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
  actor?: {
    name: string;
    avatar_url?: string | null;
    avatar?: string | null;
  };
}

export default function NotificationsPage() {
  const supabase = createClient();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  // Только для интерфейса: «Не удалось загрузить» и кнопка «Повторить»
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // silent: тихое обновление при новом уведомлении (без мигающей загрузки и без экрана ошибки)
  const loadNotifications = async (currentUserId: string, silent = false) => {
    if (!silent) {
      setIsLoading(true);
      setLoadError(false);
    }

    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", currentUserId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Ошибка загрузки уведомлений:", error);
      if (!silent) setLoadError(true);
      setIsLoading(false);
      return;
    }

    const rows = data || [];

    const actorIds = Array.from(
      new Set(
        rows
          .map((notification) => notification.actor_id)
          .filter(Boolean)
      )
    );

    let profilesMap = new Map<
      string,
      {
        name: string;
        avatar_url?: string | null;
        avatar?: string | null;
      }
    >();

    if (actorIds.length > 0) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, name, avatar_url, avatar")
        .in("id", actorIds);

      profilesMap = new Map(
        (profiles || []).map((profile) => [
          profile.id,
          {
            name: profile.name,
            avatar_url: profile.avatar_url,
            avatar: profile.avatar,
          },
        ])
      );
    }

    const formattedNotifications: Notification[] = rows.map(
      (notification) => ({
        ...notification,
        actor: profilesMap.get(notification.actor_id),
      })
    );

    setNotifications(formattedNotifications);
    setIsLoading(false);
  };

  useEffect(() => {
    const loadUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setIsLoading(false);
        return;
      }

      setUserId(user.id);
      await loadNotifications(user.id);
    };

    loadUser();
  }, [reloadKey]);

  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel("notifications_page")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          loadNotifications(userId, true);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const markAsRead = async (notificationId: string) => {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notificationId);

    if (error) {
      console.error("Ошибка отметки уведомления:", error);
      return;
    }

    setNotifications((prev) =>
      prev.map((notification) =>
        notification.id === notificationId
          ? { ...notification, is_read: true }
          : notification
      )
    );
  };

  const markAllAsRead = async () => {
    if (!userId) return;

    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", userId)
      .eq("is_read", false);

    if (error) {
      console.error("Ошибка отметки всех уведомлений:", error);
      return;
    }

    setNotifications((prev) =>
      prev.map((notification) => ({
        ...notification,
        is_read: true,
      }))
    );
  };

  const deleteNotification = async (notificationId: string) => {
    const { error } = await supabase
      .from("notifications")
      .delete()
      .eq("id", notificationId);

    if (error) {
      console.error("Ошибка удаления уведомления:", error);
      return;
    }

    setNotifications((prev) =>
      prev.filter((notification) => notification.id !== notificationId)
    );
  };

  const unreadCount = notifications.filter(
    (notification) => !notification.is_read
  ).length;

  const showSignedOut = !userId && !isLoading;

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 pt-1">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="text-[length:var(--mingle-text-24)] font-extrabold tracking-tight text-[color:var(--mingle-text-primary)] sm:text-[length:var(--mingle-text-32)]">
              Уведомления
            </h1>
            <Badge variant="notification" count={unreadCount} max={9} aria-label={"Непрочитанных: " + unreadCount} />
          </div>
          <p className="mt-1 text-[length:var(--mingle-text-15)] text-[color:var(--mingle-text-secondary)]">
            Здесь будут ваши лайки, мэтчи и другие события
          </p>
        </div>

        {unreadCount > 0 && !isLoading && (
          <Button variant="soft" size="sm" onClick={markAllAsRead}>
            Прочитать все
          </Button>
        )}
      </div>

      {isLoading ? (
        <NotificationsSkeleton />
      ) : showSignedOut ? (
        <NotificationsSignedOut />
      ) : loadError ? (
        <PeopleError title="Не удалось загрузить уведомления" onRetry={() => setReloadKey((k) => k + 1)} />
      ) : notifications.length === 0 ? (
        <NotificationsEmpty />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <ul>
            {notifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                item={{
                  id: notification.id,
                  type: notification.type,
                  title: notification.title,
                  message: notification.message,
                  is_read: notification.is_read,
                  created_at: notification.created_at,
                  actorName: notification.actor?.name || "Пользователь",
                  actorAvatar:
                    notification.actor?.avatar_url ||
                    notification.actor?.avatar ||
                    null,
                }}
                onMarkRead={markAsRead}
                onDelete={deleteNotification}
              />
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}