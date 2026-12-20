"use client";

import * as React from "react";
import { cn } from "@/lib/cn";
import Link from "next/link";
import { Button, Icon, buttonVariants, type IconName } from "@/components/mingle-ui";

export type RelationStatus = "none" | "liked" | "matched";

/** Минимум данных об анкете, нужный для отображения. Настоящий тип Person со страницы ему подходит. */
export interface PersonCardData {
  id: string;
  name: string;
  age?: number;
  city?: string;
  bio?: string;
  interests?: string[];
  is_verified?: boolean;
}

function getInitials(name?: string) {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[1][0]).toUpperCase();
}

/** Фото анкеты. Нет ссылки или фото не загрузилось — аккуратная заглушка с инициалами, без «сломанной картинки». */
export function PersonPhoto({
  src,
  name,
  className,
  zoomOnHover = false,
}: {
  src?: string | null;
  name?: string;
  className?: string;
  zoomOnHover?: boolean;
}) {
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => setFailed(false), [src]);
  const showImage = !!src && !failed;

  return (
    <div
      className={cn(
        "relative h-full w-full overflow-hidden",
        "bg-gradient-to-br from-[color:var(--mingle-primary-soft)] to-[color:var(--mingle-accent-soft)]",
        className
      )}
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center text-[length:var(--mingle-text-32)] font-extrabold text-[color:var(--mingle-primary-text)] opacity-60"
      >
        {getInitials(name)}
      </span>
      {showImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src as string}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className={cn(
            "absolute inset-0 h-full w-full object-cover",
            zoomOnHover &&
              "motion-safe:transition-transform motion-safe:duration-[var(--mingle-duration-slow)] motion-safe:ease-[var(--mingle-ease-standard)] motion-safe:group-hover:scale-[1.04]"
          )}
        />
      )}
    </div>
  );
}

export function personTitle(person: PersonCardData) {
  return person.name + (person.age ? ", " + person.age : "");
}

/** Кнопка действия: лайкнуть / лайк отправлен / написать. Тексты и состояния как на прежней странице. */
export function PersonAction({
  status,
  busy = false,
  onLike,
  onChat,
  size = "sm",
  longChatLabel = false,
  chatHref,
}: {
  status: RelationStatus;
  busy?: boolean;
  onLike: () => void;
  onChat: () => void;
  size?: "sm" | "md";
  longChatLabel?: boolean;
  /** Если задан, «Написать» — настоящая ссылка (открывается в новой вкладке, подгружается заранее), а не кнопка с onChat */
  chatHref?: string;
}) {
  if (status === "matched" && chatHref) {
    return (
      <Link href={chatHref} className={buttonVariants({ size, fullWidth: true })}>
        <Icon name="messages" size={18} />
        {longChatLabel ? "Написать сообщение" : "Написать"}
      </Link>
    );
  }
  if (status === "matched") {
    return (
      <Button
        size={size}
        fullWidth
        onClick={onChat}
        leftIcon={<Icon name="messages" size={18} />}
      >
        {longChatLabel ? "Написать сообщение" : "Написать"}
      </Button>
    );
  }
  if (status === "liked") {
    return (
      <Button
        size={size}
        fullWidth
        variant="secondary"
        disabled
        className="!whitespace-normal px-3 py-2 text-center leading-tight"
        leftIcon={<Icon name="check" size={18} className="hidden sm:block" />}
      >
        Лайк отправлен
      </Button>
    );
  }
  return (
    <Button
      size={size}
      fullWidth
      variant="soft"
      loading={busy}
      onClick={onLike}
      leftIcon={<Icon name="likes" size={18} />}
    >
      Лайкнуть
    </Button>
  );
}

export interface PersonCardProps {
  person: PersonCardData;
  photoUrl?: string | null;
  /** Настоящий статус «в сети» (last_seen меньше 5 минут). Не передан — значок не рисуется. */
  online?: boolean;
  status: RelationStatus;
  busy?: boolean;
  onLike: () => void;
  onChat: () => void;
  /** Открыть подробную анкету (фото, полное описание, интересы) */
  onOpen: () => void;
  /** Слот для меню «Пожаловаться / Заблокировать» (ReportBlockMenu) */
  menu?: React.ReactNode;
  /** Ссылка для кнопки «Написать» (см. PersonAction) */
  chatHref?: string;
  /** Короткая подпись над кнопкой, например «Мэтч вчера» */
  caption?: string;
  /** Метка в левом верхнем углу фото, например «Новый». Если человек «в сети», показывается «В сети». */
  badge?: string;
  /** primary — розовая (по умолчанию), neutral — тёмная полупрозрачная (для времени и т. п.) */
  badgeTone?: "primary" | "neutral";
  /** Иконка перед подписью (по умолчанию «мэтчи») */
  captionIcon?: IconName;
  /** Свои кнопки вместо стандартной «Лайкнуть / Написать» (например, «Лайк в ответ» и «Пропустить») */
  actions?: React.ReactNode;
  className?: string;
}

/**
 * Карточка анкеты: крупное фото, имя и город поверх него, под фото — описание, интересы и действие.
 * ВАЖНО: у <article> и его родителей нет transform/filter/overflow-hidden на пути к меню,
 * иначе окно жалобы внутри ReportBlockMenu (position: fixed) оказалось бы обрезано карточкой.
 */
export default function PersonCard({
  person,
  photoUrl,
  online = false,
  status,
  busy = false,
  onLike,
  onChat,
  onOpen,
  menu,
  chatHref,
  caption,
  badge,
  badgeTone = "primary",
  captionIcon = "matches",
  actions,
  className,
}: PersonCardProps) {
  const interests = person.interests ?? [];
  const shown = interests.slice(0, 2);
  const rest = interests.length - shown.length;
  const title = personTitle(person);

  return (
    <article
      className={cn(
        "group relative flex flex-col rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)]",
        "bg-[color:var(--mingle-surface)] text-[color:var(--mingle-text-primary)] shadow-[shadow:var(--mingle-shadow-xs)]",
        "transition-[box-shadow,border-color] duration-[var(--mingle-duration-normal)] ease-[var(--mingle-ease-standard)]",
        "hover:border-[color:var(--mingle-border-strong)] hover:shadow-[shadow:var(--mingle-shadow-md)]",
        className
      )}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={"Открыть анкету: " + title}
        className={cn(
          "relative block aspect-[4/5] w-full overflow-hidden rounded-t-[calc(var(--mingle-radius-xl)-1px)] text-left",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[color:var(--mingle-focus-ring)]"
        )}
      >
        <PersonPhoto src={photoUrl} name={person.name} zoomOnHover />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
        />
        <span className="absolute inset-x-0 bottom-0 flex flex-col gap-0.5 p-3 text-white sm:p-4">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-[length:var(--mingle-text-16)] font-bold leading-tight sm:text-[length:var(--mingle-text-18)]">
              {title}
            </span>
            {person.is_verified && (
              <Icon name="verified" size={18} className="shrink-0 text-sky-300" label="Профиль подтверждён" />
            )}
          </span>
          {person.city && (
            <span className="flex items-center gap-1 text-[length:var(--mingle-text-13)] text-white/85">
              <Icon name="pin" size={14} className="shrink-0" />
              <span className="truncate">{person.city}</span>
            </span>
          )}
        </span>
      </button>

      {online && (
        <span className="pointer-events-none absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[length:var(--mingle-text-12)] font-semibold text-white backdrop-blur-sm">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[color:var(--mingle-online)]" />В сети
        </span>
      )}

      {!online && badge && (
        <span
          className={cn(
            "pointer-events-none absolute left-2.5 top-2.5 inline-flex items-center rounded-full px-2.5 py-1 text-[length:var(--mingle-text-12)] font-bold",
            badgeTone === "neutral"
              ? "bg-black/60 text-white backdrop-blur-sm"
              : "bg-[color:var(--mingle-primary)] text-[color:var(--mingle-primary-foreground)]"
          )}
        >
          {badge}
        </span>
      )}

      {menu && (
        <div
          className={cn(
            "absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 shadow-[shadow:var(--mingle-shadow-sm)]",
            // ReportBlockMenu стилизован по-старому и общий для нескольких страниц, поэтому здесь только подгоняем размер:
            // кнопка-«три точки» 44px (удобно нажимать), тёмная на белом круге, список не шире карточки
            "[&>div>button]:!h-11 [&>div>button]:!w-11 [&>div>button]:!text-gray-700",
            "[&>div>div.absolute]:!top-12 [&>div>div.absolute]:!w-40"
          )}
        >
          {menu}
        </div>
      )}

      <div className="flex flex-1 flex-col gap-3 p-3 sm:p-4">
        {person.bio && (
          <p className="line-clamp-2 text-[length:var(--mingle-text-14)] leading-snug text-[color:var(--mingle-text-secondary)]">
            {person.bio}
          </p>
        )}
        {shown.length > 0 && (
          <ul aria-label="Интересы" className="flex flex-wrap gap-1.5">
            {shown.map((tag) => (
              <li
                key={tag}
                className="max-w-full truncate rounded-full bg-[color:var(--mingle-primary-soft)] px-2.5 py-1 text-[length:var(--mingle-text-12)] font-semibold text-[color:var(--mingle-primary-text)]"
              >
                #{tag}
              </li>
            ))}
            {rest > 0 && (
              <li className="rounded-full bg-[color:var(--mingle-surface-secondary)] px-2.5 py-1 text-[length:var(--mingle-text-12)] font-semibold text-[color:var(--mingle-text-secondary)]">
                +{rest}
              </li>
            )}
          </ul>
        )}
        {caption && (
          <p className="flex items-center gap-1.5 text-[length:var(--mingle-text-12)] text-[color:var(--mingle-text-muted)]">
            <Icon name={captionIcon} size={14} className="shrink-0" />
            {caption}
          </p>
        )}
        <div className="mt-auto pt-1">
          {actions ?? <PersonAction status={status} busy={busy} onLike={onLike} onChat={onChat} chatHref={chatHref} />}
        </div>
      </div>
    </article>
  );
}