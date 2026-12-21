"use client";

import * as React from "react";
import { Button, Icon, type IconName } from "@/components/mingle-ui";
import PeopleFilters, { type PeopleFiltersProps } from "./PeopleFilters";
import PersonCard, { type PersonCardData, type RelationStatus } from "./PersonCard";
import PersonDetailsModal from "./PersonDetailsModal";
import { PeopleEmpty, PeopleError, PeopleGrid, PeopleGridSkeleton } from "./PeopleStates";

export interface PeopleViewProps<T extends PersonCardData> {
  /** Заголовок и подзаголовок страницы (по умолчанию «Поиск») */
  title?: string;
  subtitle?: string;
  /** Подписи состояний для других страниц (по умолчанию как у «Людей») */
  errorTitle?: string;
  loadingLabel?: string;
  countLabel?: string;
  /** loading — скелетон; error — ошибка загрузки; ready — список или пустое состояние */
  state: "loading" | "error" | "ready";
  filters: PeopleFiltersProps;
  hasActiveFilters: boolean;
  onReset: () => void;
  onRetry: () => void;

  /** Уже отфильтрованные анкеты, которые нужно показать сейчас (первая порция) */
  people: T[];
  /** Сколько анкет осталось за пределами показанной порции */
  remaining: number;
  onShowMore: () => void;

  getPhotoUrl: (person: T) => string | null | undefined;
  isOnline?: (person: T) => boolean;
  getStatus?: (person: T) => RelationStatus;
  isBusy?: (person: T) => boolean;
  /** На странице «Мэтчи» лайк не нужен: все карточки уже со статусом matched */
  onLike?: (person: T) => void;
  onChat?: (person: T) => void;
  /** Если задан, «Написать» становится ссылкой */
  getChatHref?: (person: T) => string | undefined;
  getCaption?: (person: T) => string | undefined;
  getBadge?: (person: T) => string | undefined;
  /** Скрыть панель фильтров (например, пока нет ни одного мэтча) */
  hideFilters?: boolean;
  /** Своё пустое состояние, когда данных нет совсем (без активных фильтров) */
  emptyNone?: React.ReactNode;
  /** Сообщение над сеткой (например, «Это мэтч!») */
  notice?: React.ReactNode;
  badgeTone?: "primary" | "neutral";
  captionIcon?: IconName;
  /** Свои кнопки на карточке и в окне анкеты (например, «Лайк в ответ» и «Пропустить») */
  renderActions?: (person: T) => React.ReactNode;
  renderDetailsActions?: (person: T) => React.ReactNode;
  /** Все фото открытой анкеты (галерея в окне). Если не передано, показывается одно фото. */
  detailsPhotos?: string[];
  detailsPhotosLoading?: boolean;
  /** Управление открытой анкетой снаружи: если страница сама подгружает данные открытой анкеты */
  openedId?: string | null;
  onOpenChange?: (id: string | null) => void;
  /** Меню «Пожаловаться / Заблокировать» для карточки */
  renderMenu?: (person: T) => React.ReactNode;
}

/**
 * Страница «Люди» целиком, без бизнес-логики: всё, что нужно, приходит свойствами.
 * Её используют и настоящая страница (app/people/page.tsx), и временный Preview.
 */
export default function PeopleView<T extends PersonCardData>({
  title = "Поиск",
  subtitle = "Знакомства в Mingle",
  errorTitle,
  loadingLabel,
  countLabel,
  state,
  filters,
  hasActiveFilters,
  onReset,
  onRetry,
  people,
  remaining,
  onShowMore,
  getPhotoUrl,
  isOnline,
  getStatus,
  isBusy,
  onLike,
  onChat,
  getChatHref,
  getCaption,
  getBadge,
  hideFilters = false,
  emptyNone,
  notice,
  badgeTone,
  captionIcon,
  renderActions,
  renderDetailsActions,
  detailsPhotos,
  detailsPhotosLoading,
  openedId,
  onOpenChange,
  renderMenu,
}: PeopleViewProps<T>) {
  // Какая анкета открыта в подробном окне. Это только состояние интерфейса;
  // страница может управлять им сама (openedId / onOpenChange).
  const [innerOpenId, setInnerOpenId] = React.useState<string | null>(null);
  const controlled = onOpenChange !== undefined;
  const openId = controlled ? openedId ?? null : innerOpenId;
  const setOpenId = (id: string | null) => (controlled ? onOpenChange?.(id) : setInnerOpenId(id));
  const opened = openId ? people.find((p) => p.id === openId) ?? null : null;

  return (
    <div>
      <div className="pb-1 pt-1">
        <h1 className="text-[length:var(--mingle-text-24)] font-extrabold tracking-tight text-[color:var(--mingle-text-primary)] sm:text-[length:var(--mingle-text-32)]">
          {title}
        </h1>
        <p className="mt-1 text-[length:var(--mingle-text-15)] text-[color:var(--mingle-text-secondary)]">
          {subtitle}
        </p>
      </div>

      {!hideFilters && <PeopleFilters {...filters} loading={state === "loading"} countLabel={countLabel} />}

      {notice && <div className="mt-3">{notice}</div>}

      <div className="mt-2">
        {state === "loading" ? (
          <PeopleGridSkeleton label={loadingLabel} />
        ) : state === "error" ? (
          <PeopleError onRetry={onRetry} title={errorTitle} />
        ) : people.length === 0 ? (
          !hasActiveFilters && emptyNone ? (
            emptyNone
          ) : (
            <PeopleEmpty filtered={hasActiveFilters} onReset={onReset} />
          )
        ) : (
          <>
            <PeopleGrid>
              {people.map((person) => (
                <PersonCard
                  key={person.id}
                  person={person}
                  photoUrl={getPhotoUrl(person)}
                  online={isOnline?.(person) ?? false}
                  status={getStatus?.(person) ?? "none"}
                  busy={isBusy?.(person) ?? false}
                  onLike={() => onLike?.(person)}
                  onChat={() => onChat?.(person)}
                  actions={renderActions?.(person)}
                  badgeTone={badgeTone}
                  captionIcon={captionIcon}
                  onOpen={() => setOpenId(person.id)}
                  menu={renderMenu?.(person)}
                  chatHref={getChatHref?.(person)}
                  caption={getCaption?.(person)}
                  badge={getBadge?.(person)}
                />
              ))}
            </PeopleGrid>

            {remaining > 0 && (
              <div className="mt-6 flex justify-center">
                <Button
                  variant="secondary"
                  size="md"
                  onClick={onShowMore}
                  rightIcon={<Icon name="chevronDown" size={18} />}
                  className="w-full sm:w-auto sm:min-w-64"
                >
                  Показать ещё ({remaining})
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      <PersonDetailsModal
        person={opened}
        photoUrl={opened ? getPhotoUrl(opened) : undefined}
        online={opened ? isOnline?.(opened) ?? false : false}
        status={opened ? getStatus?.(opened) ?? "none" : "none"}
        busy={opened ? isBusy?.(opened) ?? false : false}
        onLike={() => opened && onLike?.(opened)}
        onChat={() => opened && onChat?.(opened)}
        photos={detailsPhotos}
        photosLoading={detailsPhotosLoading}
        footer={opened ? renderDetailsActions?.(opened) : undefined}
        captionIcon={captionIcon}
        onClose={() => setOpenId(null)}
        chatHref={opened ? getChatHref?.(opened) : undefined}
        caption={opened ? getCaption?.(opened) : undefined}
      />
    </div>
  );
}