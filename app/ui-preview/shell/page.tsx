"use client";

import { ShellFrame } from "@/components/mingle-shell";
import { Card, EmptyState, Button } from "@/components/mingle-ui";

/* ВРЕМЕННАЯ страница для проверки оболочки (этап B2). Удаляется вместе с app/ui-preview.
   Данные пользователя и счётчики настоящие. Подсвеченный пункт меню («Мэтчи») подставлен вручную. */
export default function ShellPreviewPage() {
  return (
    <ShellFrame pathnameOverride="/matches">
      <div className="space-y-4">
        <h1 className="text-[length:var(--mingle-text-24)] font-extrabold">Так будет выглядеть страница в оболочке</h1>
        <Card>
          <p className="text-[length:var(--mingle-text-15)] text-[color:var(--mingle-text-secondary)]">
            Это содержимое страницы. Шапка, боковое меню и нижняя панель на телефоне приходят из оболочки.
            Нажмите на аватар справа сверху, чтобы открыть меню профиля.
          </p>
        </Card>
        {[1, 2, 3, 4].map((n) => (
          <Card key={n} interactive>
            <h2 className="text-[length:var(--mingle-text-18)] font-bold">Карточка {n}</h2>
            <p className="mt-1 text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
              Прокрутите страницу: шапка прилипает к верху, нижняя панель на телефоне остаётся на месте и ничего не закрывает.
            </p>
          </Card>
        ))}
        <Card padding="none">
          <EmptyState icon="💌" title="Пока пусто" description="Так выглядит пустое состояние внутри оболочки." action={<Button variant="soft">Действие</Button>} />
        </Card>
      </div>
    </ShellFrame>
  );
}