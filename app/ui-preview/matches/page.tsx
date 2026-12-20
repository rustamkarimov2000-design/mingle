"use client";

import * as React from "react";
import { ShellFrame } from "@/components/mingle-shell";
import { Chip } from "@/components/mingle-ui";
import { PeopleView, type PersonCardData } from "@/components/people";
import { MatchesEmpty, formatMatchDate, isNewMatch } from "@/components/matches";

/* ВРЕМЕННАЯ страница предпросмотра этапа C2 (удаляется вместе с app/ui-preview).
   ВСЕ мэтчи ниже, их фото, города и интересы — ДЕМО-ЗАГЛУШКИ интерфейса, не настоящие люди и не данные из базы.
   Ничего не сохраняется и не отправляется. Шапка и меню настоящие (ваш аккаунт). */

type DemoMatch = PersonCardData & { photo?: string | null; createdAt: string };

function gradientPhoto(a: string, b: string) {
  const svg =
    "<svg xmlns='http://www.w3.org/2000/svg' width='400' height='500' viewBox='0 0 400 500'>" +
    "<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='" + a + "'/><stop offset='1' stop-color='" + b + "'/></linearGradient></defs>" +
    "<rect width='400' height='500' fill='url(#g)'/>" +
    "<text x='200' y='260' font-family='sans-serif' font-size='28' font-weight='700' fill='white' fill-opacity='0.75' text-anchor='middle'>ДЕМО-ФОТО</text></svg>";
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

const PH = [gradientPhoto("#F472B6", "#8B5CF6"), gradientPhoto("#FB923C", "#EC4899"), gradientPhoto("#38BDF8", "#6366F1"), gradientPhoto("#34D399", "#0EA5E9")];
/* Даты зависят от текущего времени, поэтому демо-список собирается уже в браузере (после загрузки страницы),
   а не при сборке сайта: Next не разрешает читать текущее время на этапе сборки. */
function buildDemo(): DemoMatch[] {
  const ago = (hours: number) => new Date(Date.now() - hours * 3600000).toISOString();
  return [
  { id: "m1", name: "Демо-мэтч 1", age: 25, city: "Город А", interests: ["Интерес 1", "Интерес 2", "Интерес 3", "Интерес 4"], is_verified: true, photo: PH[0], createdAt: ago(3) },
  { id: "m2", name: "Демо-мэтч 2", age: 30, city: "Город Б", interests: ["Интерес 2"], photo: PH[1], createdAt: ago(30) },
  { id: "m3", name: "Демо без фото", age: 28, city: "Город А", interests: [], photo: null, createdAt: ago(24 * 4) },
  { id: "m4", name: "Демо-мэтч с очень длинным именем, которое не помещается", age: 34, city: "Город с очень длинным названием", interests: ["Интерес 3", "Интерес 1"], photo: PH[2], createdAt: ago(24 * 15) },
  { id: "m5", name: "Демо-мэтч 5", age: 22, city: "Город В", interests: ["Интерес 4"], is_verified: true, photo: PH[3], createdAt: ago(24 * 75) },
  { id: "m6", name: "Демо, фото не грузится", age: 27, city: "Город Б", interests: ["Интерес 1"], photo: "/__demo_missing_photo.jpg", createdAt: ago(24 * 2.5) },
  ];
}

type Mode = "data" | "loading" | "none" | "empty" | "error";
const MODES: { id: Mode; label: string }[] = [
  { id: "data", label: "Мэтчи" },
  { id: "loading", label: "Загрузка" },
  { id: "empty", label: "Ничего не нашлось" },
  { id: "none", label: "Мэтчей нет совсем" },
  { id: "error", label: "Ошибка" },
];

/* Копия разметки и классов ReportBlockMenu (без запросов к базе): чтобы проверить компоновку меню на карточке. */
function DemoMenu({ onAction }: { onAction: (text: string) => void }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((p) => !p)} title="Ещё" className="w-7 h-7 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition cursor-pointer text-lg leading-none">⋯</button>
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

export default function MatchesPreviewPage() {
  const [demo, setDemo] = React.useState<DemoMatch[]>([]);
  React.useEffect(() => setDemo(buildDemo()), []);
  const [mode, setMode] = React.useState<Mode>("data");
  const [dark, setDark] = React.useState(false);
  const [note, setNote] = React.useState("—");
  const [city, setCity] = React.useState("Все");
  const [gender, setGender] = React.useState("Все");
  const [interest, setInterest] = React.useState("Все");
  const [minAge, setMinAge] = React.useState(18);
  const [maxAge, setMaxAge] = React.useState(99);

  const shownCity = mode === "empty" ? "Город А" : city;
  const list: DemoMatch[] = mode === "data" ? demo : [];
  const filtersActive = mode === "empty" || city !== "Все" || gender !== "Все" || interest !== "Все" || minAge !== 18 || maxAge !== 99;
  const resetAll = () => { setCity("Все"); setGender("Все"); setInterest("Все"); setMinAge(18); setMaxAge(99); if (mode === "empty") setMode("data"); setNote("Нажата «Сбросить»"); };

  return (
    <ShellFrame pathnameOverride="/matches">
      <div className="mb-4 space-y-3 rounded-[var(--mingle-radius-lg)] border border-dashed border-[color:var(--mingle-border-strong)] p-4">
        <p className="text-[length:var(--mingle-text-14)] font-semibold text-[color:var(--mingle-text-primary)]">
          ПРЕДПРОСМОТР C2. Мэтчи ниже — демо-заглушки, не настоящие люди. Данные не из базы, ничего не сохраняется.
          Фильтры здесь только меняют вид элементов, настоящая фильтрация работает на самой странице.
        </p>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Состояние страницы">
          {MODES.map((m) => (
            <Chip key={m.id} size="sm" selected={mode === m.id} onClick={() => setMode(m.id)}>{m.label}</Chip>
          ))}
          <span className="mx-1 h-5 w-px bg-[color:var(--mingle-border-strong)]" aria-hidden="true" />
          <Chip size="sm" selected={dark} onClick={() => setDark((d) => !d)}>Тёмная тема (только этот блок)</Chip>
        </div>
        <p className="text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">Последнее действие: {note}</p>
      </div>

      <div className={(dark ? "dark " : "") + "rounded-[var(--mingle-radius-xl)] bg-[color:var(--mingle-background)] px-4 pb-6 text-[color:var(--mingle-text-primary)] sm:px-6"}>
        <PeopleView<DemoMatch>
          title="Мэтчи"
          subtitle="Здесь те, кто лайкнул вас в ответ"
          errorTitle="Не удалось загрузить мэтчи"
          loadingLabel="Загружаем мэтчи…"
          countLabel="Мэтчей"
          state={mode === "loading" || demo.length === 0 ? "loading" : mode === "error" ? "error" : "ready"}
          onRetry={() => { setNote("Нажата «Повторить»"); setMode("loading"); setTimeout(() => setMode("data"), 900); }}
          onReset={resetAll}
          hasActiveFilters={filtersActive}
          hideFilters={mode === "none"}
          emptyNone={<MatchesEmpty />}
          filters={{
            cityOptions: ["Все", "Город А", "Город Б", "Город В"], selectedCity: shownCity, onCityChange: setCity,
            genderOptions: ["Все", "Демо-значение 1", "Демо-значение 2"], selectedGender: gender, onGenderChange: setGender,
            interestOptions: ["Все", "Интерес 1", "Интерес 2", "Интерес 3", "Интерес 4"], selectedInterest: interest, onInterestChange: setInterest,
            minAge, maxAge, defaultMinAge: 18, defaultMaxAge: 99,
            onMinAgeInput: (raw) => setMinAge(Math.min(Number(raw) || 18, maxAge)),
            onMaxAgeInput: (raw) => setMaxAge(Math.max(Number(raw) || 99, minAge)),
            onReset: resetAll, onResetAll: resetAll, resultCount: list.length,
          }}
          people={list}
          remaining={0}
          onShowMore={() => {}}
          getPhotoUrl={(m) => m.photo}
          isOnline={() => false}
          getStatus={() => "matched"}
          isBusy={() => false}
          onChat={(m) => setNote("Демо: откроется чат с " + m.name)}
          getChatHref={(m) => "#demo-chat-" + m.id}
          getCaption={(m) => formatMatchDate(m.createdAt)}
          getBadge={(m) => (isNewMatch(m.createdAt) ? "Новый" : undefined)}
          renderMenu={() => <DemoMenu onAction={setNote} />}
        />
      </div>
    </ShellFrame>
  );
}