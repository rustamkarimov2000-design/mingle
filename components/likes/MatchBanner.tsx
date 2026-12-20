"use client";

import Link from "next/link";
import { Icon, buttonVariants } from "@/components/mingle-ui";

/** «Это мэтч!» после ответного лайка. Закрывается крестиком (только в интерфейсе). */
export default function MatchBanner({ name, onClose }: { name: string; onClose: () => void }) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-3 rounded-[var(--mingle-radius-lg)] border border-[color:var(--mingle-primary)] bg-[color:var(--mingle-primary-soft)] p-3 pl-4 text-[color:var(--mingle-primary-text)]"
    >
      <Icon name="matches" size={22} className="shrink-0" />
      <p className="min-w-0 flex-1 text-[length:var(--mingle-text-15)] font-semibold">
        Это мэтч! Вы и {name} понравились друг другу
      </p>
      <Link href="/matches" className={buttonVariants({ size: "sm" })}>
        Смотреть мэтчи
      </Link>
      <button
        type="button"
        onClick={onClose}
        aria-label="Закрыть сообщение"
        className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--mingle-focus-ring)]"
      >
        <Icon name="close" size={20} />
      </button>
    </div>
  );
}