import * as React from "react";
import { cn } from "@/lib/cn";

const PADDING = {
  none: "",
  sm: "p-3",
  md: "p-4 sm:p-5",
  lg: "p-5 sm:p-6",
} as const;

type CardTag = "div" | "section" | "article" | "aside" | "li";

export interface CardProps extends React.HTMLAttributes<HTMLElement> {
  as?: CardTag;
  padding?: keyof typeof PADDING;
  /** Лёгкий подъём и тень при наведении (для кликабельных карточек) */
  interactive?: boolean;
}

export default function Card({
  as = "div",
  padding = "md",
  interactive = false,
  className,
  children,
  ...props
}: CardProps) {
  return React.createElement(
    as,
    {
      className: cn(
        "rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)]",
        "bg-[color:var(--mingle-surface)] text-[color:var(--mingle-text-primary)]",
        "shadow-[shadow:var(--mingle-shadow-xs)]",
        PADDING[padding],
        interactive &&
          "transition-[box-shadow,transform] duration-[var(--mingle-duration-normal)] ease-[var(--mingle-ease-standard)] hover:-translate-y-0.5 hover:shadow-[shadow:var(--mingle-shadow-md)]",
        className
      ),
      ...props,
    },
    children
  );
}