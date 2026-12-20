"use client";

import * as React from "react";
import { ShellFrame } from "@/components/mingle-shell";
import { Chip } from "@/components/mingle-ui";
import { PeopleView, type PersonCardData, type RelationStatus } from "@/components/people";

/* ВРЕМЕННАЯ страница предпросмотра этапа C1 (удаляется вместе с app/ui-preview).
   ВСЕ анкеты ниже, их фото, города и интересы — ДЕМО-ЗАГЛУШКИ интерфейса, не настоящие люди и не данные из базы.
   Ничего не сохраняется и не отправляется. Шапка и меню настоящие (ваш аккаунт), как на /ui-preview/shell. */

type DemoPerson = PersonCardData & { photo?: string | null; online?: boolean; relation: RelationStatus };

function gradientPhoto(a: string, b: string) {
  const svg =
    "<svg xmlns='http://www.w3.org/2000/svg' width='400' height='500' viewBox='0 0 400 500'>" +
    "<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='" + a + "'/><stop offset='1' stop-color='" + b + "'/></linearGradient></defs>" +
    "<rect width='400' height='500' fill='url(#g)'/>" +
    "<text x='200' y='260' font-family='sans-serif' font-size='28' font-weight='700' fill='white' fill-opacity='0.75' text-anchor='middle'>ДЕМО-ФОТО</text></svg>";
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

const PHOTOS = [
  gradientPhoto("#F472B6", "#8B5CF6"),
  gradientPhoto("#FB923C", "#EC4899"),
  gradientPhoto("#38BDF8", "#6366F1"),
  gradientPhoto("#34D399", "#0EA5E9"),
];

const DEMO: DemoPerson[] = [
  { id: "d1", name: "Демо-анкета 1", age: 24, city: "Город А", bio: "Демо-текст о себе: короткое описание, которое показывается на карточке в две строки и обрезается, если оно длиннее.", interests: ["Интерес 1", "Интерес 2", "Интерес 3", "Интерес 4"], is_verified: true, photo: PHOTOS[0], online: true, relation: "none" },
  { id: "d2", name: "Демо-анкета 2", age: 31, city: "Город Б", bio: "Ещё один демо-текст.", interests: ["Интерес 2"], photo: PHOTOS[1], relation: "liked" },
  { id: "d3", name: "Демо-анкета 3", age: 27, city: "Город А", interests: ["Интерес 1", "Интерес 3"], is_verified: true, photo: PHOTOS[2], relation: "matched" },
  { id: "d4", name: "Демо без фото", age: 29, city: "Город В", bio: "У этой анкеты нет фотографии: показывается заглушка с инициалами.", interests: [], photo: null, relation: "none" },
  { id: "d5", name: "Демо-анкета с очень длинным именем, которое не помещается", age: 35, city: "Город с очень длинным названием для проверки обрезки", bio: "Проверка длинных строк.", interests: ["Очень длинный интерес для проверки обрезки"], photo: PHOTOS[3], relation: "none" },
  { id: "d6", name: "Демо, фото не грузится", age: 22, city: "Город Б", bio: "Ссылка на фото не открывается, поэтому видна заглушка без значка сломанной картинки.", interests: ["Интерес 1"], photo: "/__demo_missing_photo.jpg", relation: "none" },
  { id: "d7", name: "Демо-анкета 7", age: 40, city: "Город А", interests: ["Интерес 4", "Интерес 2"], photo: PHOTOS[1], online: true, relation: "none" },
  { id: "d8", name: "Демо-анкета 8", age: 26, city: "Город В", bio: "Демо-текст.", interests: ["Интерес 3"], photo: PHOTOS[0], relation: "none" },
];

type Mode = "data" | "loading" | "empty" | "none" | "error";

const MODES: { id: Mode; label: string }[] = [
  { id: "data", label: "Анкеты" },
  { id: "loading", label: "Загрузка" },
  { id: "empty", label: "Ничего не нашлось" },
  { id: "none", label: "Анкет нет совсем" },
  { id: "error", label: "Ошибка" },
];

/* Копия разметки и классов ReportBlockMenu (без запросов к базе): нужна, чтобы проверить компоновку меню на карточке. */
function DemoMenu({ onAction }: { onAction: (text: string) => void }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        title="Ещё"
        className="w-7 h-7 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition cursor-pointer text-lg leading-none"
      >
        ⋯
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-8 z-20 bg-white rounded-2xl shadow-lg border border-gray-100 py-1 w-48 text-xs">
            <button type="button" onClick={() => { setOpen(false); onAction("Демо: жалоба не отправляется"); }} className="w-full text-left px-4 py-2.5 hover:bg-gray-50 text-gray-700 font-medium cursor-pointer">🚩 Пожаловаться</button>
            <button type="button" onClick={() => { setOpen(false); onAction("Демо: блокировка не выполняется"); }} className="w-full text-left px-4 py-2.5 hover:bg-red-50 text-red-600 font-medium cursor-pointer">🚫 Заблокировать</button>
          </div>
        </>
      )}
    </div>
  );
}

export default function PeoplePreviewPage() {
  const [mode, setMode] = React.useState<Mode>("data");
  const [dark, setDark] = React.useState(false);
  const [note, setNote] = React.useState("—");
  const [visible, setVisible] = React.useState(6);

  const [search, setSearch] = React.useState("");
  const [city, setCity] = React.useState("Все");
  const [gender, setGender] = React.useState("Все");
  const [interest, setInterest] = React.useState("Все");
  const [minAge, setMinAge] = React.useState(18);
  const [maxAge, setMaxAge] = React.useState(99);
  const [relations, setRelations] = React.useState<Record<string, RelationStatus>>({});
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const shownCity = mode === "empty" ? "Город А" : city;
  const list: DemoPerson[] = mode === "data" ? DEMO : [];

  return (
    <ShellFrame pathnameOverride="/people">
      <div className="mb-4 space-y-3 rounded-[var(--mingle-radius-lg)] border border-dashed border-[color:var(--mingle-border-strong)] p-4">
        <p className="text-[length:var(--mingle-text-14)] font-semibold text-[color:var(--mingle-text-primary)]">
          ПРЕДПРОСМОТР C1. Анкеты ниже — демо-заглушки, не настоящие люди. Данные не из базы, ничего не сохраняется.
          Поиск и фильтры здесь только меняют вид элементов, настоящая фильтрация работает на самой странице.
        </p>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Состояние страницы">
          {MODES.map((m) => (
            <Chip key={m.id} size="sm" selected={mode === m.id} onClick={() => { setMode(m.id); setVisible(6); }}>
              {m.label}
            </Chip>
          ))}
          <span className="mx-1 h-5 w-px bg-[color:var(--mingle-border-strong)]" aria-hidden="true" />
          <Chip size="sm" selected={dark} onClick={() => setDark((d) => !d)}>
            Тёмная тема (только этот блок)
          </Chip>
        </div>
        <p className="text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
          Последнее действие: {note}
        </p>
      </div>

      <div className={(dark ? "dark " : "") + "rounded-[var(--mingle-radius-xl)] bg-[color:var(--mingle-background)] px-4 pb-6 text-[color:var(--mingle-text-primary)] sm:px-6"}>
        <PeopleView<DemoPerson>
          state={mode === "loading" ? "loading" : mode === "error" ? "error" : "ready"}
          onRetry={() => { setNote("Нажата «Повторить»"); setMode("loading"); setTimeout(() => setMode("data"), 900); }}
          onReset={() => { setNote("Нажата «Сбросить фильтры»"); setMode("data"); setCity("Все"); setSearch(""); }}
          hasActiveFilters={mode === "empty" || search !== "" || city !== "Все" || gender !== "Все" || interest !== "Все" || minAge !== 18 || maxAge !== 99}
          filters={{
            search, onSearchChange: setSearch,
            cityOptions: ["Все", "Город А", "Город Б", "Город В"], selectedCity: shownCity, onCityChange: setCity,
            genderOptions: ["Все", "Демо-значение 1", "Демо-значение 2"], selectedGender: gender, onGenderChange: setGender,
            interestOptions: ["Все", "Интерес 1", "Интерес 2", "Интерес 3", "Интерес 4"], selectedInterest: interest, onInterestChange: setInterest,
            minAge, maxAge, defaultMinAge: 18, defaultMaxAge: 99,
            onMinAgeInput: (raw) => setMinAge(Math.min(Number(raw) || 18, maxAge)),
            onMaxAgeInput: (raw) => setMaxAge(Math.max(Number(raw) || 99, minAge)),
            onReset: () => { setCity("Все"); setGender("Все"); setInterest("Все"); setMinAge(18); setMaxAge(99); setSearch(""); if (mode === "empty") setMode("data"); },
            onResetAll: () => { setCity("Все"); setGender("Все"); setInterest("Все"); setMinAge(18); setMaxAge(99); setSearch(""); setNote("Нажата «Сбросить всё»"); if (mode === "empty") setMode("data"); },
            resultCount: list.length,
          }}
          people={list.slice(0, visible)}
          remaining={Math.max(list.length - visible, 0)}
          onShowMore={() => setVisible((v) => v + 6)}
          getPhotoUrl={(p) => p.photo}
          isOnline={(p) => !!p.online}
          getStatus={(p) => relations[p.id] ?? p.relation}
          isBusy={(p) => busyId === p.id}
          onLike={(p) => {
            setBusyId(p.id);
            setNote("Демо: «Лайкнуть» у " + p.name);
            setTimeout(() => { setRelations((r) => ({ ...r, [p.id]: "liked" })); setBusyId(null); }, 700);
          }}
          onChat={(p) => setNote("Демо: на настоящей странице откроется чат с " + p.name)}
          renderMenu={() => <DemoMenu onAction={setNote} />}
        />
      </div>
    </ShellFrame>
  );
}