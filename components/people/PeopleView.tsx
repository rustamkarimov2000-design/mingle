"use client";

import * as React from "react";
import { Button, Icon } from "@/components/mingle-ui";
import PeopleFilters, { type PeopleFiltersProps } from "./PeopleFilters";
import PersonCard, { type PersonCardData, type RelationStatus } from "./PersonCard";
import PersonDetailsModal from "./PersonDetailsModal";
import { PeopleEmpty, PeopleError, PeopleGrid, PeopleGridSkeleton } from "./PeopleStates";

export interface PeopleViewProps<T extends PersonCardData> {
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
  isOnline: (person: T) => boolean;
  getStatus: (person: T) => RelationStatus;
  isBusy: (person: T) => boolean;
  onLike: (person: T) => void;
  onChat: (person: T) => void;
  /** Меню «Пожаловаться / Заблокировать» для карточки */
  renderMenu?: (person: T) => React.ReactNode;
}

/**
 * Страница «Люди» целиком, без бизнес-логики: всё, что нужно, приходит свойствами.
 * Её используют и настоящая страница (app/people/page.tsx), и временный Preview.
 */
export default function PeopleView<T extends PersonCardData>({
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
  renderMenu,
}: PeopleViewProps<T>) {
  // Какая анкета открыта в подробном окне. Это только состояние интерфейса.
  const [openId, setOpenId] = React.useState<string | null>(null);
  const opened = openId ? people.find((p) => p.id === openId) ?? null : null;

  return (
    <div>
      <div className="pb-1 pt-1">
        <h1 className="text-[length:var(--mingle-text-24)] font-extrabold tracking-tight text-[color:var(--mingle-text-primary)] sm:text-[length:var(--mingle-text-32)]">
          Люди
        </h1>
        <p className="mt-1 text-[length:var(--mingle-text-15)] text-[color:var(--mingle-text-secondary)]">
          Знакомства в Mingle
        </p>
      </div>

      <PeopleFilters {...filters} loading={state === "loading"} />

      <div className="mt-2">
        {state === "loading" ? (
          <PeopleGridSkeleton />
        ) : state === "error" ? (
          <PeopleError onRetry={onRetry} />
        ) : people.length === 0 ? (
          <PeopleEmpty filtered={hasActiveFilters} onReset={onReset} />
        ) : (
          <>
            <PeopleGrid>
              {people.map((person) => (
                <PersonCard
                  key={person.id}
                  person={person}
                  photoUrl={getPhotoUrl(person)}
                  online={isOnline(person)}
                  status={getStatus(person)}
                  busy={isBusy(person)}
                  onLike={() => onLike(person)}
                  onChat={() => onChat(person)}
                  onOpen={() => setOpenId(person.id)}
                  menu={renderMenu?.(person)}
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
        online={opened ? isOnline(opened) : false}
        status={opened ? getStatus(opened) : "none"}
        busy={opened ? isBusy(opened) : false}
        onLike={() => opened && onLike(opened)}
        onChat={() => opened && onChat(opened)}
        onClose={() => setOpenId(null)}
      />
    </div>
  );
}