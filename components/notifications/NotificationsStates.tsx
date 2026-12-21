import Link from "next/link";
import { Card, EmptyState, Icon, buttonVariants } from "@/components/mingle-ui";

export function NotificationsSkeleton({ count = 5 }: { count?: number }) {
  const bar = "rounded-full bg-[color:var(--mingle-surface-active)]";
  return (
    <Card padding="none" role="status" aria-live="polite" aria-busy="true" className="overflow-hidden">
      <span className="sr-only">Загружаем уведомления…</span>
      <ul aria-hidden="true" className="motion-safe:animate-pulse">
        {Array.from({ length: count }, (_, i) => (
          <li key={i} className="flex items-center gap-3 border-b border-[color:var(--mingle-border)] p-4 last:border-b-0 sm:p-5">
            <div className="h-14 w-14 shrink-0 rounded-full bg-[color:var(--mingle-surface-active)]" />
            <div className="flex-1 space-y-2">
              <div className={bar + " h-3 w-1/3"} />
              <div className={bar + " h-3 w-3/4"} />
              <div className={bar + " h-2.5 w-16"} />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Уведомлений нет */
export function NotificationsEmpty() {
  return (
    <Card padding="none">
      <EmptyState
        className="py-14"
        icon={<Icon name="bell" size={28} />}
        title="Пока нет уведомлений"
        description="Когда кто-нибудь поставит вам лайк или появится новый мэтч, здесь появится уведомление."
        action={
          <Link href="/discover" className={buttonVariants({ size: "md" })}>
            Смотреть анкеты
          </Link>
        }
      />
    </Card>
  );
}

/** Пользователь не вошёл (как и раньше: страница не перенаправляет, а предлагает войти) */
export function NotificationsSignedOut() {
  return (
    <Card padding="none">
      <EmptyState
        className="py-14"
        icon={<Icon name="bell" size={28} />}
        title="Уведомления"
        description="Войдите в аккаунт, чтобы видеть свои уведомления."
        action={
          <Link href="/auth/login" className={buttonVariants({ size: "md" })}>
            Войти
          </Link>
        }
      />
    </Card>
  );
}