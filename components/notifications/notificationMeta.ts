import type { IconName } from "@/components/mingle-ui/Icon";

/** Иконка по типу уведомления (раньше были эмодзи) */
export function getNotificationIcon(type: string): IconName {
  switch (type) {
    case "like":
      return "likes";
    case "match":
      return "matches";
    case "comment":
      return "messages";
    case "message":
      return "mail";
    case "follow":
      return "profile";
    case "event_join":
      return "events";
    case "new_user":
      return "people";
    case "verification":
      return "verified";
    default:
      return "bell";
  }
}

export interface NotificationAction {
  label: string;
  href: string;
  tone: "primary" | "soft";
}

/** Кнопка-ссылка на строке: те же четыре типа и те же адреса, что и на прежней странице */
export function getNotificationAction(type: string): NotificationAction | null {
  switch (type) {
    case "match":
      return { label: "Мэтч", href: "/matches", tone: "primary" };
    case "like":
      return { label: "Посмотреть", href: "/likes", tone: "soft" };
    case "new_user":
      return { label: "Админка", href: "/admin", tone: "soft" };
    case "event_join":
      return { label: "События", href: "/events", tone: "soft" };
    default:
      return null;
  }
}

/** «только что», «5 мин. назад», «3 ч. назад», «2 дн. назад», дальше дата. Тот же текст, что и раньше. */
export function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const diff = Math.floor((Date.now() - date.getTime()) / 1000);

  if (diff < 60) return "только что";

  const minutes = Math.floor(diff / 60);
  if (minutes < 60) return minutes + " мин. назад";

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours + " ч. назад";

  const days = Math.floor(hours / 24);
  if (days < 7) return days + " дн. назад";

  return date.toLocaleDateString("ru-RU");
}