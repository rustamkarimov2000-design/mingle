"use client";

import * as React from "react";
import { cn } from "@/lib/cn";
import { Badge, Button, Chip, Icon, Input, Modal } from "@/components/mingle-ui";

export const FILTER_ALL = "Все";

export interface PeopleFiltersProps {
  /** Поиск необязателен: на странице «Мэтчи» его нет */
  search?: string;
  onSearchChange?: (value: string) => void;

  /** Списки значений. Первым элементом идёт «Все», как на прежней странице. */
  cityOptions: string[];
  selectedCity: string;
  onCityChange: (value: string) => void;

  genderOptions: string[];
  selectedGender: string;
  onGenderChange: (value: string) => void;

  interestOptions: string[];
  selectedInterest: string;
  onInterestChange: (value: string) => void;

  minAge: number;
  maxAge: number;
  defaultMinAge: number;
  defaultMaxAge: number;
  /** Получают строку из поля; ограничения (не меньше 18, не больше max и т. д.) остаются в логике страницы */
  onMinAgeInput: (raw: string) => void;
  onMaxAgeInput: (raw: string) => void;

  /** Сбросить только фильтры (кнопка «Сбросить» в окне фильтров) */
  onReset: () => void;
  /** Сбросить фильтры и поисковый запрос (ссылка «Сбросить всё» под полем поиска) */
  onResetAll: () => void;
  /** Сколько анкет подходит под текущие фильтры */
  resultCount: number;
  /** Пока загружаем — число не показываем */
  loading?: boolean;
  /** Слово перед числом, по умолчанию «Найдено» */
  countLabel?: string;
}

function RemovableChip({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={"Убрать фильтр: " + label}
      className={cn(
        "relative inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[length:var(--mingle-text-13)] font-semibold",
        "bg-[color:var(--mingle-primary-soft)] text-[color:var(--mingle-primary-text)]",
        "before:absolute before:inset-x-0 before:-inset-y-1 before:content-['']",
        "transition-[filter] duration-[var(--mingle-duration-fast)] hover:brightness-[0.97]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--mingle-focus-ring)]"
      )}
    >
      {label}
      <Icon name="close" size={14} />
    </button>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2.5">
      <h3 className="text-[length:var(--mingle-text-14)] font-bold text-[color:var(--mingle-text-primary)]">{title}</h3>
      {children}
    </section>
  );
}

/**
 * Панель поиска и фильтров: поле поиска и кнопка «Фильтры» (окно), под ними выбранные фильтры в виде
 * удаляемых «таблеток» и число найденных анкет. Фильтры те же, что и раньше: город, пол, возраст, интерес.
 */
export default function PeopleFilters(props: PeopleFiltersProps) {
  const {
    search, onSearchChange,
    cityOptions, selectedCity, onCityChange,
    genderOptions, selectedGender, onGenderChange,
    interestOptions, selectedInterest, onInterestChange,
    minAge, maxAge, defaultMinAge, defaultMaxAge, onMinAgeInput, onMaxAgeInput,
    onReset, onResetAll, resultCount, loading = false, countLabel = "Найдено",
  } = props;

  const [open, setOpen] = React.useState(false);

  const ageChanged = minAge !== defaultMinAge || maxAge !== defaultMaxAge;
  const active: { key: string; label: string; clear: () => void }[] = [];
  if (selectedCity !== FILTER_ALL) active.push({ key: "city", label: selectedCity, clear: () => onCityChange(FILTER_ALL) });
  if (selectedGender !== FILTER_ALL) active.push({ key: "gender", label: selectedGender, clear: () => onGenderChange(FILTER_ALL) });
  if (selectedInterest !== FILTER_ALL)
    active.push({ key: "interest", label: "#" + selectedInterest, clear: () => onInterestChange(FILTER_ALL) });
  if (ageChanged)
    active.push({
      key: "age",
      label: minAge + "–" + maxAge + " лет",
      clear: () => {
        onMinAgeInput(String(defaultMinAge));
        onMaxAgeInput(String(defaultMaxAge));
      },
    });

  return (
    <div
      className={cn(
        // прилипает под шапкой; сплошной фон, чтобы карточки не просвечивали
        "sticky top-[var(--mingle-header-height)] z-20 -mx-4 space-y-3 px-4 py-3 sm:-mx-6 sm:px-6",
        "bg-[color:var(--mingle-background)]"
      )}
    >
      <div className="flex items-start gap-2">
        {search !== undefined && onSearchChange && (
          <Input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Имя или город"
            aria-label="Поиск по имени или городу"
            leftIcon={<Icon name="search" size={20} />}
            wrapperClassName="flex-1"
          />
        )}
        <Button
          variant="secondary"
          size="md"
          className={search === undefined ? "w-full sm:w-auto" : undefined}
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          leftIcon={<Icon name="filters" size={20} />}
        >
          Фильтры
          <Badge count={active.length} variant="primary" aria-label={"Активных фильтров: " + active.length} />
        </Button>
      </div>

      <div className="flex min-h-9 flex-wrap items-center gap-2">
        <p
          aria-live="polite"
          className="mr-1 text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]"
        >
          {loading ? "Загружаем…" : countLabel + ": " + resultCount}
        </p>
        {active.map((f) => (
          <RemovableChip key={f.key} label={f.label} onClick={f.clear} />
        ))}
        {active.length > 0 && (
          <button
            type="button"
            onClick={onResetAll}
            className="min-h-9 rounded-full px-2 text-[length:var(--mingle-text-13)] font-semibold text-[color:var(--mingle-text-secondary)] underline-offset-2 hover:text-[color:var(--mingle-text-primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--mingle-focus-ring)]"
          >
            Сбросить всё
          </button>
        )}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Фильтры"
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={onReset}>
              Сбросить
            </Button>
            <Button onClick={() => setOpen(false)}>Показать {resultCount}</Button>
          </>
        }
      >
        <div className="space-y-6 pb-2">
          <Section title="Город">
            <div className="flex flex-wrap gap-2">
              {cityOptions.map((city) => (
                <Chip key={city} size="sm" selected={selectedCity === city} onClick={() => onCityChange(city)}>
                  {city}
                </Chip>
              ))}
            </div>
          </Section>

          <Section title="Пол">
            {genderOptions.length > 1 ? (
              <div className="flex flex-wrap gap-2">
                {genderOptions.map((gender) => (
                  <Chip key={gender} size="sm" selected={selectedGender === gender} onClick={() => onGenderChange(gender)}>
                    {gender}
                  </Chip>
                ))}
              </div>
            ) : (
              <p className="text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-muted)]">
                Нет данных о поле в анкетах
              </p>
            )}
          </Section>

          <Section title={"Возраст: " + minAge + "–" + maxAge}>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="От"
                type="number"
                inputMode="numeric"
                min={defaultMinAge}
                max={maxAge}
                value={minAge}
                onChange={(e) => onMinAgeInput(e.target.value)}
              />
              <Input
                label="До"
                type="number"
                inputMode="numeric"
                min={minAge}
                max={defaultMaxAge}
                value={maxAge}
                onChange={(e) => onMaxAgeInput(e.target.value)}
              />
            </div>
          </Section>

          <Section title="Интересы">
            {interestOptions.length > 1 ? (
              <div className="flex flex-wrap gap-2">
                {interestOptions.map((tag) => (
                  <Chip key={tag} size="sm" selected={selectedInterest === tag} onClick={() => onInterestChange(tag)}>
                    {tag === FILTER_ALL ? tag : "#" + tag}
                  </Chip>
                ))}
              </div>
            ) : (
              <p className="text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-muted)]">
                Нет данных об интересах в анкетах
              </p>
            )}
          </Section>
        </div>
      </Modal>
    </div>
  );
}