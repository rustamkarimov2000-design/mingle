"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";
import { Avatar, Button, Icon, buttonVariants } from "@/components/mingle-ui";
import { formatTimeAgo, getNotificationAction, getNotificationIcon } from "./notificationMeta";

export interface NotificationItemData {
  id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  actorName: string;
  actorAvatar: string | null;
}

interface NotificationItemProps {
  item: NotificationItemData;
  onMarkRead: (id: string) => void;
  onDelete: (id: string) => void;
}

/** Одна строка уведомления. Только внешний вид: все действия приходят свойствами. */
export default function NotificationItem({ item, onMarkRead, onDelete }: NotificationItemProps) {
  const action = getNotificationAction(item.type);
  const unread = !item.is_read;

  return (
    <li
      className={cn(
        "flex flex-col gap-3 border-b border-[color:var(--mingle-border)] p-4 last:border-b-0 sm:flex-row sm:items-center sm:p-5",
        unread ? "bg-[color:var(--mingle-primary-soft)]" : "bg-[color:var(--mingle-surface)]"
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
        <div className="relative shrink-0">
          <Avatar src={item.actorAvatar} name={item.actorName} size="lg" />
          <span
            aria-hidden="true"
            className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] text-[color:var(--mingle-primary-text)] shadow-[shadow:var(--mingle-shadow-sm)]"
          >
            <Icon name={getNotificationIcon(item.type)} size={14} />
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <h3 className="text-[length:var(--mingle-text-15)] font-bold leading-snug text-[color:var(--mingle-text-primary)]">
              {item.title}
            </h3>
            {unread && (
              <>
                <span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[color:var(--mingle-primary)]" />
                <span className="sr-only">Новое</span>
              </>
            )}
          </div>
          <p className="mt-0.5 break-words text-[length:var(--mingle-text-14)] leading-snug text-[color:var(--mingle-text-secondary)]">
            {item.message}
          </p>
          <time
            dateTime={item.created_at}
            className="mt-1 block text-[length:var(--mingle-text-12)] text-[color:var(--mingle-text-muted)]"
          >
            {formatTimeAgo(item.created_at)}
          </time>
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-end gap-1">
        {action && (
          <Link
            href={action.href}
            onClick={() => onMarkRead(item.id)}
            className={buttonVariants({ variant: action.tone === "primary" ? "primary" : "soft", size: "sm" })}
          >
            {action.label}
          </Link>
        )}
        {unread && (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Отметить как прочитанное"
            title="Отметить как прочитанное"
            onClick={() => onMarkRead(item.id)}
          >
            <Icon name="check" size={20} />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          aria-label="Удалить уведомление"
          title="Удалить"
          onClick={() => onDelete(item.id)}
          className="hover:!text-[color:var(--mingle-danger)]"
        >
          <Icon name="trash" size={20} />
        </Button>
      </div>
    </li>
  );
}