import * as React from "react";
import { cn } from "@/lib/cn";

const VARIANTS = {
  /** счётчик уведомлений */
  notification: "bg-[color:var(--mingle-badge-bg)] text-[color:var(--mingle-badge-text)]",
  neutral: "bg-[color:var(--mingle-surface-secondary)] text-[color:var(--mingle-text-secondary)]",
  primary: "bg-[color:var(--mingle-primary-soft)] text-[color:var(--mingle-primary-text)]",
  accent: "bg-[color:var(--mingle-accent-soft)] text-[color:var(--mingle-accent)]",
} as const;

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: keyof typeof VARIANTS;
  /** Если передано число, показывается оно (больше max — «99+»), а при 0 бейдж скрывается */
  count?: number;
  max?: number;
}

export default function Badge({
  variant = "primary",
  count,
  max = 99,
  className,
  children,
  ...props
}: BadgeProps) {
  if (typeof count === "number" && count <= 0) return null;
  const content = typeof count === "number" ? (count > max ? max + "+" : String(count)) : children;
  return (
    <span
      className={cn(
        "inline-flex min-h-5 min-w-5 items-center justify-center rounded-full px-1.5",
        "text-[length:var(--mingle-text-12)] font-bold leading-none",
        VARIANTS[variant],
        className
      )}
      {...props}
    >
      {content}
    </span>
  );
}