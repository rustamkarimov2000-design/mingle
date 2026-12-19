"use client";

import * as React from "react";
import { cn } from "@/lib/cn";

export interface SwitchProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onChange" | "role" | "children"> {
  /** Управляемый режим: значение хранит родитель */
  checked?: boolean;
  /** Неуправляемый режим: начальное значение */
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Подпись для скринридеров (обязательна, если рядом нет видимого текста с aria-labelledby) */
  label?: string;
}

/** Переключатель вкл/выкл. Область нажатия 44px по высоте. */
const Switch = React.forwardRef<HTMLButtonElement, SwitchProps>(function Switch(
  { checked, defaultChecked = false, onCheckedChange, label, disabled, className, onClick, ...props },
  ref
) {
  const [inner, setInner] = React.useState(defaultChecked);
  const isControlled = checked !== undefined;
  const value = isControlled ? checked : inner;

  return (
    <button
      ref={ref}
      type="button"
      role="switch"
      aria-checked={value}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented) return;
        const next = !value;
        if (!isControlled) setInner(next);
        onCheckedChange?.(next);
      }}
      className={cn(
        "relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full p-1",
        // невидимое расширение области нажатия до 44px
        "before:absolute before:inset-x-0 before:-inset-y-1.5 before:content-['']",
        "transition-colors duration-[var(--mingle-duration-normal)] ease-[var(--mingle-ease-standard)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--mingle-focus-ring)]",
        "focus-visible:ring-offset-2 focus-visible:ring-offset-[color:var(--mingle-background)]",
        "disabled:cursor-not-allowed disabled:opacity-50",
        value ? "bg-[color:var(--mingle-primary)]" : "bg-[color:var(--mingle-border-strong)]",
        className
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none block h-6 w-6 rounded-full bg-white shadow-[shadow:var(--mingle-shadow-sm)]",
          "transition-transform duration-[var(--mingle-duration-normal)] ease-[var(--mingle-ease-spring)]",
          value ? "translate-x-6" : "translate-x-0"
        )}
      />
    </button>
  );
});

export default Switch;