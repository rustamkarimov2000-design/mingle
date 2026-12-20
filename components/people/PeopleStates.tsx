import * as React from "react";
import { cn } from "@/lib/cn";
import { Button, Card, EmptyState, Icon } from "@/components/mingle-ui";

/** Общая сетка карточек: 2 колонки на телефоне, до 4 на широком экране */
export function PeopleGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4", className)}>{children}</div>
  );
}

export function PersonCardSkeleton() {
  const bar = "rounded-full bg-[color:var(--mingle-surface-active)]";
  return (
    <div
      aria-hidden="true"
      className="flex flex-col rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] motion-safe:animate-pulse"
    >
      <div className="aspect-[4/5] rounded-t-[calc(var(--mingle-radius-xl)-1px)] bg-[color:var(--mingle-surface-active)]" />
      <div className="flex flex-col gap-3 p-3 sm:p-4">
        <div className="space-y-2">
          <div className={cn(bar, "h-3 w-5/6")} />
          <div className={cn(bar, "h-3 w-2/3")} />
        </div>
        <div className="flex gap-1.5">
          <div className={cn(bar, "h-6 w-16")} />
          <div className={cn(bar, "h-6 w-12")} />
        </div>
        <div className="h-11 rounded-[var(--mingle-radius-md)] bg-[color:var(--mingle-surface-active)]" />
      </div>
    </div>
  );
}

export function PeopleGridSkeleton({ count = 8, label = "Загружаем анкеты…" }: { count?: number; label?: string }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}</span>
      <PeopleGrid>
        {Array.from({ length: count }, (_, i) => (
          <PersonCardSkeleton key={i} />
        ))}
      </PeopleGrid>
    </div>
  );
}

/** filtered: true — анкеты есть, но под запрос никто не подошёл; false — анкет нет совсем */
export function PeopleEmpty({ filtered, onReset }: { filtered: boolean; onReset: () => void }) {
  return (
    <Card padding="none">
      <EmptyState
        className="py-14"
        icon={<Icon name="search" size={28} />}
        title={filtered ? "Никого не нашлось" : "Пока здесь никого нет"}
        description={
          filtered
            ? "Попробуйте изменить запрос или смягчить фильтры."
            : "Как только появятся новые анкеты, вы увидите их здесь."
        }
        action={
          filtered ? (
            <Button variant="soft" leftIcon={<Icon name="refresh" size={18} />} onClick={onReset}>
              Сбросить фильтры
            </Button>
          ) : undefined
        }
      />
    </Card>
  );
}

export function PeopleError({ onRetry, title = "Не удалось загрузить анкеты" }: { onRetry: () => void; title?: string }) {
  return (
    <Card padding="none" role="alert">
      <EmptyState
        className="py-14"
        icon={<Icon name="alert" size={28} />}
        title={title}
        description="Проверьте соединение и попробуйте ещё раз. Если не получится, обновите страницу."
        action={
          <Button leftIcon={<Icon name="refresh" size={18} />} onClick={onRetry}>
            Повторить
          </Button>
        }
      />
    </Card>
  );
}