import type { Metadata } from "next";
import A3Demo from "./A3Demo";
import { Avatar, Badge, Button, buttonVariants, Card, Chip, EmptyState, Input, Spinner, Textarea } from "@/components/mingle-ui";

/* ВРЕМЕННАЯ страница для проверки компонентов Mingle 2.0 (этапы A2 и A3).
   После проверки удалите папку app/ui-preview целиком. */
export const metadata: Metadata = {
  title: "UI preview",
  robots: { index: false, follow: false },
};

function Showcase({ title }: { title: string }) {
  return (
    <div className="space-y-5 rounded-[28px] bg-[color:var(--mingle-background)] p-5 text-[color:var(--mingle-text-primary)] sm:p-6">
      <h2 className="text-[length:var(--mingle-text-24)] font-extrabold">{title}</h2>

      <Card className="space-y-4">
        <h3 className="text-[length:var(--mingle-text-18)] font-bold">Кнопки</h3>
        <div className="flex flex-wrap gap-3">
          <Button>Основная</Button>
          <Button variant="secondary">Вторичная</Button>
          <Button variant="soft">Мягкая</Button>
          <Button variant="ghost">Прозрачная</Button>
          <Button variant="danger">Удалить</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm">Маленькая 44</Button>
          <Button size="md">Обычная 48</Button>
          <Button size="lg">Большая 56</Button>
          <Button size="icon" variant="secondary" aria-label="Лайк">♥</Button>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button loading>Отправка</Button>
          <Button disabled>Недоступна</Button>
          <a href="#" className={buttonVariants({ variant: "primary" })}>Ссылка как кнопка</a>
        </div>
      </Card>

      <Card className="space-y-4">
        <h3 className="text-[length:var(--mingle-text-18)] font-bold">Поля ввода</h3>
        <Input label="Имя" placeholder="Как вас зовут?" hint="Так вас увидят другие" />
        <Input label="Город" placeholder="Москва" error="Укажите город" />
        <Input label="Отключено" placeholder="Нельзя изменить" disabled />
        <Textarea label="О себе" placeholder="Расскажите о себе" />
      </Card>

      <Card className="space-y-4">
        <h3 className="text-[length:var(--mingle-text-18)] font-bold">Фильтры, бейджи, аватары</h3>
        <div className="flex flex-wrap gap-2">
          <Chip selected>Все</Chip>
          <Chip>Дружба</Chip>
          <Chip>Свидания</Chip>
          <Chip count={4}>Общение</Chip>
          <Chip size="sm">Маленький</Chip>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge count={5} variant="notification" />
          <Badge count={128} variant="notification" />
          <Badge variant="primary">Интересы</Badge>
          <Badge variant="accent">AI</Badge>
          <Badge variant="neutral">Онлайн</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Avatar name="Рустам" size="xs" />
          <Avatar name="Рустам" size="sm" />
          <Avatar name="Рустам Н" size="md" online />
          <Avatar name="Алина" size="lg" src="/broken-image.jpg" />
          <Avatar name="Мария Иванова" size="xl" online />
        </div>
        <div className="flex items-center gap-3 text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
          <Spinner size="sm" /> <Spinner size="md" /> <Spinner size="lg" /> загрузка
        </div>
      </Card>

      <A3Demo />

      <Card padding="none" interactive>
        <EmptyState
          icon="💌"
          title="Пока нет лайков"
          description="Когда кто-то поставит вам лайк, он появится здесь."
          action={<Button variant="soft">Смотреть людей</Button>}
        />
      </Card>
    </div>
  );
}

export default function UiPreviewPage() {
  return (
    <main className="mx-auto grid max-w-7xl gap-6 p-4 lg:grid-cols-2">
      <Showcase title="Светлая тема" />
      {/* .dark на обёртке включает тёмные токены только внутри неё */}
      <div className="dark">
        <Showcase title="Тёмная тема" />
      </div>
    </main>
  );
}