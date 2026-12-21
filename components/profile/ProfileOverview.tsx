"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { Card, Icon } from "@/components/mingle-ui";
import { PersonGallery } from "@/components/people";

/** Какие данные анкеты показывает страница. Поля те же, что на прежней странице профиля. */
export interface ProfileOverviewData {
  name?: string;
  age?: number;
  city?: string;
  bio?: string;
  occupation?: string;
  interests?: string[];
  is_verified?: boolean;
  dating_goal?: string;
  worldview?: string;
  zodiac_sign?: string;
  height?: number;
  education?: string;
  children?: string;
  languages?: string[];
  alcohol?: string;
  smoking?: string;
  prompts?: { question: string; answer: string }[];
}

export interface ProfileOverviewProps {
  profile: ProfileOverviewData | null;
  photos: string[];
  /** Кнопки внизу (например, «Редактировать» и «Выйти») */
  actions?: React.ReactNode;
  /** Показать ссылку «Подтвердите профиль» (для своей непроверенной анкеты) */
  showVerifyLink?: boolean;
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-2.5 text-[length:var(--mingle-text-13)] font-semibold uppercase tracking-wide text-[color:var(--mingle-text-muted)]">
      {children}
    </h2>
  );
}

/**
 * Профиль целиком, без запросов к базе: всё приходит свойствами.
 * Слева крупное фото с галереей, справа информация (на телефоне — друг под другом).
 */
export default function ProfileOverview({ profile, photos, actions, showVerifyLink = false }: ProfileOverviewProps) {
  // Список деталей анкеты: те же поля и тот же порядок, что и раньше
  const detailRows: { label: string; value: string }[] = [];
  if (profile?.city) detailRows.push({ label: "Город", value: profile.city });
  if (profile?.worldview) detailRows.push({ label: "Мировоззрение", value: profile.worldview });
  if (profile?.zodiac_sign) detailRows.push({ label: "Знак зодиака", value: profile.zodiac_sign });
  if (profile?.height) detailRows.push({ label: "Рост", value: profile.height + " см" });
  if (profile?.education) detailRows.push({ label: "Образование", value: profile.education });
  if (profile?.children) detailRows.push({ label: "Дети", value: profile.children });
  if (profile?.languages && profile.languages.length > 0)
    detailRows.push({ label: "Языки", value: profile.languages.join(", ") });
  if (profile?.alcohol) detailRows.push({ label: "Алкоголь", value: profile.alcohol });
  if (profile?.smoking) detailRows.push({ label: "Курение", value: profile.smoking });

  const name = profile?.name || "Без имени";

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-start lg:gap-8">
      {/* ФОТО */}
      <div className="lg:sticky lg:top-[calc(var(--mingle-header-height)+16px)]">
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface-secondary)] shadow-[shadow:var(--mingle-shadow-sm)]">
          <PersonGallery photos={photos} name={name} />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] bg-gradient-to-t from-black/80 via-black/40 to-transparent p-5 pt-16 text-white">
            <h1 className="flex flex-wrap items-center gap-x-2 text-[length:var(--mingle-text-24)] font-extrabold leading-tight sm:text-[length:var(--mingle-text-32)]">
              <span className="break-words">
                {name}
                {profile?.age ? ", " + profile.age : ""}
              </span>
              {profile?.is_verified && (
                <Icon name="verified" size={22} className="shrink-0 text-sky-300" label="Профиль подтверждён" />
              )}
            </h1>
            {profile?.city && (
              <p className="mt-1 flex items-center gap-1.5 text-[length:var(--mingle-text-14)] text-white/90">
                <Icon name="pin" size={16} className="shrink-0" />
                <span className="truncate">{profile.city}</span>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ИНФОРМАЦИЯ */}
      <div className="min-w-0 space-y-4">
        {showVerifyLink && (
          <Link
            href="/verify"
            className="flex min-h-[var(--mingle-touch-min)] items-center gap-3 rounded-[var(--mingle-radius-lg)] border border-[color:var(--mingle-info)] bg-[color:var(--mingle-surface)] p-3 text-[length:var(--mingle-text-14)] font-semibold text-[color:var(--mingle-info)] transition-colors hover:bg-[color:var(--mingle-surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--mingle-focus-ring)]"
          >
            <Icon name="verified" size={20} className="shrink-0" />
            <span className="flex-1">Подтвердите профиль и получите значок</span>
            <Icon name="chevronRight" size={18} className="shrink-0" />
          </Link>
        )}

        {(profile?.dating_goal || profile?.occupation) && (
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {profile?.dating_goal && (
              <div className="flex items-center gap-2 rounded-[var(--mingle-radius-lg)] bg-[color:var(--mingle-primary-soft)] px-4 py-3 text-[length:var(--mingle-text-14)] font-semibold text-[color:var(--mingle-primary-text)]">
                <Icon name="likes" size={18} className="shrink-0" />
                <span>Я здесь для: {profile.dating_goal}</span>
              </div>
            )}
            {profile?.occupation && (
              <div className="flex items-center gap-2 rounded-[var(--mingle-radius-lg)] bg-[color:var(--mingle-surface-secondary)] px-4 py-3 text-[length:var(--mingle-text-14)] font-medium text-[color:var(--mingle-text-secondary)]">
                <Icon name="profile" size={18} className="shrink-0" />
                <span>{profile.occupation}</span>
              </div>
            )}
          </div>
        )}

        <Card padding="md">
          <SectionTitle>О себе</SectionTitle>
          <p className="whitespace-pre-line break-words text-[length:var(--mingle-text-15)] leading-relaxed text-[color:var(--mingle-text-primary)]">
            {profile?.bio || "Описание пока не заполнено."}
          </p>
        </Card>

        {profile?.prompts && profile.prompts.length > 0 && (
          <div className={cn("grid gap-3", profile.prompts.length > 1 && "sm:grid-cols-2")}>
            {profile.prompts.map((prompt, idx) => (
              <div
                key={idx}
                className="rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-gradient-to-br from-[color:var(--mingle-primary-soft)] to-[color:var(--mingle-accent-soft)] p-4"
              >
                <p className="mb-1.5 text-[length:var(--mingle-text-12)] font-bold uppercase tracking-wide text-[color:var(--mingle-primary-text)]">
                  {prompt.question}
                </p>
                <p className="break-words text-[length:var(--mingle-text-15)] font-semibold leading-relaxed text-[color:var(--mingle-text-primary)]">
                  {prompt.answer}
                </p>
              </div>
            ))}
          </div>
        )}

        {profile?.interests && profile.interests.length > 0 && (
          <Card padding="md">
            <SectionTitle>Интересы</SectionTitle>
            <ul className="flex flex-wrap gap-2">
              {profile.interests.map((interest, idx) => (
                <li
                  key={idx}
                  className="rounded-full bg-[color:var(--mingle-primary-soft)] px-3 py-1.5 text-[length:var(--mingle-text-14)] font-semibold text-[color:var(--mingle-primary-text)]"
                >
                  #{interest}
                </li>
              ))}
            </ul>
          </Card>
        )}

        {detailRows.length > 0 && (
          <Card padding="none" className="overflow-hidden">
            <div className="px-4 pt-4 sm:px-5">
              <SectionTitle>Подробнее</SectionTitle>
            </div>
            <dl>
              {detailRows.map((row, i) => (
                <div
                  key={row.label}
                  className={cn(
                    "flex items-baseline justify-between gap-4 px-4 py-3 text-[length:var(--mingle-text-14)] sm:px-5",
                    i > 0 && "border-t border-[color:var(--mingle-border)]"
                  )}
                >
                  <dt className="shrink-0 text-[color:var(--mingle-text-muted)]">{row.label}</dt>
                  <dd className="min-w-0 break-words text-right font-semibold text-[color:var(--mingle-text-primary)]">{row.value}</dd>
                </div>
              ))}
            </dl>
          </Card>
        )}

        {actions && <div className="flex flex-col gap-2 pt-1 sm:flex-row">{actions}</div>}
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  const bar = "rounded-full bg-[color:var(--mingle-surface-active)]";
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="grid gap-5 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-8">
      <span className="sr-only">Загружаем профиль…</span>
      <div aria-hidden="true" className="aspect-[4/5] w-full rounded-[var(--mingle-radius-xl)] bg-[color:var(--mingle-surface-active)] motion-safe:animate-pulse" />
      <div aria-hidden="true" className="space-y-4 motion-safe:animate-pulse">
        <div className="h-12 rounded-[var(--mingle-radius-lg)] bg-[color:var(--mingle-surface-active)]" />
        <div className="space-y-3 rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] p-5">
          <div className={bar + " h-3 w-16"} />
          <div className={bar + " h-3 w-full"} />
          <div className={bar + " h-3 w-4/5"} />
        </div>
        <div className="space-y-3 rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] p-5">
          <div className={bar + " h-3 w-20"} />
          <div className="flex gap-2">
            <div className={bar + " h-8 w-20"} />
            <div className={bar + " h-8 w-24"} />
            <div className={bar + " h-8 w-16"} />
          </div>
        </div>
      </div>
    </div>
  );
}