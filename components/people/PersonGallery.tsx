"use client";

import * as React from "react";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/mingle-ui";
import { PersonPhoto } from "./PersonCard";

export interface PersonGalleryProps {
  photos: string[];
  loading?: boolean;
  name?: string;
  className?: string;
}

/**
 * Галерея фото анкеты: полоски-индикаторы сверху, переключение касанием левой/правой трети,
 * кнопками-стрелками при наведении и клавишами ← →. Нет фото — заглушка с инициалами.
 */
export default function PersonGallery({ photos, loading = false, name, className }: PersonGalleryProps) {
  const [index, setIndex] = React.useState(0);
  React.useEffect(() => setIndex(0), [photos]);

  const count = photos.length;
  const go = (delta: number) => setIndex((i) => Math.min(Math.max(i + delta, 0), Math.max(count - 1, 0)));

  const zone =
    "group absolute inset-y-0 z-[1] flex w-1/3 items-center px-2 focus-visible:outline-none";
  const arrow =
    "flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white opacity-0 transition-opacity duration-[var(--mingle-duration-fast)] group-hover:opacity-100 group-focus-visible:opacity-100 group-focus-visible:ring-2 group-focus-visible:ring-white max-sm:hidden";

  return (
    <div
      role="group"
      aria-roledescription="галерея"
      aria-label={name ? "Фото: " + name : "Фото"}
      tabIndex={count > 1 ? 0 : undefined}
      onKeyDown={(e) => {
        if (count < 2) return;
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          go(-1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          go(1);
        }
      }}
      className={cn(
        "relative h-full w-full overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[color:var(--mingle-focus-ring)]",
        className
      )}
    >
      <PersonPhoto src={photos[index]} name={name} />

      {loading && (
        <span className="absolute inset-x-0 bottom-3 text-center text-[length:var(--mingle-text-12)] font-semibold text-white/90">
          Загружаем фото…
        </span>
      )}

      {count > 1 && (
        <>
          <ol aria-hidden="true" className="pointer-events-none absolute inset-x-3 top-3 z-[2] flex gap-1.5">
            {photos.map((_, i) => (
              <li key={i} className={cn("h-1 flex-1 rounded-full", i === index ? "bg-white" : "bg-white/40")} />
            ))}
          </ol>
          <button type="button" onClick={() => go(-1)} aria-disabled={index === 0} aria-label="Предыдущее фото" className={cn(zone, "left-0 justify-start")}>
            <span className={cn(arrow, index === 0 && "!hidden")}>
              <Icon name="chevronRight" size={20} className="rotate-180" />
            </span>
          </button>
          <button type="button" onClick={() => go(1)} aria-disabled={index === count - 1} aria-label="Следующее фото" className={cn(zone, "right-0 justify-end")}>
            <span className={cn(arrow, index === count - 1 && "!hidden")}>
              <Icon name="chevronRight" size={20} />
            </span>
          </button>
          <span className="sr-only" aria-live="polite">
            Фото {index + 1} из {count}
          </span>
        </>
      )}
    </div>
  );
}