import * as React from "react";
import { cn } from "@/lib/cn";

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  /** md — 44px, sm — 36px (область нажатия всё равно 44px) */
  size?: "sm" | "md";
  /** Небольшое число справа, например количество */
  count?: number;
}

/** Фильтр-«таблетка» (категории, теги). Переключается через aria-pressed. */
const Chip = React.forwardRef<HTMLButtonElement, ChipProps>(function Chip(
  { selected = false, size = "md", count, className, children, type = "button", ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-pressed={selected}
      className={cn(
        "relative inline-flex items-center justify-center gap-1.5 whitespace-nowrap select-none rounded-full border font-semibold",
        "transition-[background-color,border-color,color,transform] duration-[var(--mingle-duration-fast)] ease-[var(--mingle-ease-standard)]",
        "active:scale-[0.97]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--mingle-focus-ring)]",
        size === "md"
          ? "min-h-[var(--mingle-touch-min)] px-4 text-[length:var(--mingle-text-14)]"
          : "min-h-9 px-3 text-[length:var(--mingle-text-13)] before:absolute before:inset-x-0 before:-inset-y-1 before:content-['']",
        selected
          ? "border-transparent bg-[color:var(--mingle-primary)] text-[color:var(--mingle-primary-foreground)]"
          : "border-[color:var(--mingle-border-strong)] bg-[color:var(--mingle-surface)] text-[color:var(--mingle-text-secondary)] hover:bg-[color:var(--mingle-surface-hover)] hover:text-[color:var(--mingle-text-primary)]",
        className
      )}
      {...props}
    >
      {children}
      {typeof count === "number" && (
        <span className="text-[length:var(--mingle-text-12)] font-bold opacity-80">{count}</span>
      )}
    </button>
  );
});

export default Chip;