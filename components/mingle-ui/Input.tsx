import * as React from "react";
import { cn } from "@/lib/cn";

/* Общие стили поля ввода: 48px, шрифт 16px (на iPhone так страница не «подпрыгивает» при фокусе) */
const fieldBase = [
  "w-full bg-[color:var(--mingle-surface)] text-[color:var(--mingle-text-primary)]",
  "text-[length:var(--mingle-text-16)] leading-normal",
  "border border-[color:var(--mingle-border-strong)] rounded-[var(--mingle-radius-md)]",
  "placeholder:text-[color:var(--mingle-text-muted)]",
  "transition-[border-color,box-shadow] duration-[var(--mingle-duration-fast)] ease-[var(--mingle-ease-standard)]",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--mingle-focus-ring)]",
  "focus-visible:border-[color:var(--mingle-focus-ring)]",
  "disabled:cursor-not-allowed disabled:bg-[color:var(--mingle-disabled-surface)] disabled:text-[color:var(--mingle-disabled)]",
  "aria-[invalid=true]:border-[color:var(--mingle-danger)] aria-[invalid=true]:focus-visible:ring-[color:var(--mingle-danger)]",
];

interface FieldShellProps {
  id: string;
  label?: string;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}

function FieldShell({ id, label, hint, error, className, children }: FieldShellProps) {
  return (
    <div className={cn("flex w-full flex-col gap-1.5", className)}>
      {label && (
        <label
          htmlFor={id}
          className="text-[length:var(--mingle-text-14)] font-medium text-[color:var(--mingle-text-primary)]"
        >
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p id={id + "-error"} role="alert" className="text-[length:var(--mingle-text-13)] text-[color:var(--mingle-danger)]">
          {error}
        </p>
      ) : hint ? (
        <p id={id + "-hint"} className="text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  label?: string;
  hint?: string;
  error?: string;
  /** Иконка слева внутри поля */
  leftIcon?: React.ReactNode;
  /** Класс для внешней обёртки (сам input стилизуется через className) */
  wrapperClassName?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, leftIcon, wrapperClassName, className, id, ...props },
  ref
) {
  const autoId = React.useId();
  const fieldId = id ?? autoId;
  const describedBy = error ? fieldId + "-error" : hint ? fieldId + "-hint" : undefined;

  return (
    <FieldShell id={fieldId} label={label} hint={hint} error={error} className={wrapperClassName}>
      <div className="relative">
        {leftIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[color:var(--mingle-text-muted)]"
          >
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(fieldBase, "h-[var(--mingle-control-height)] px-4", leftIcon && "pl-11", className)}
          {...props}
        />
      </div>
    </FieldShell>
  );
});

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  wrapperClassName?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, error, wrapperClassName, className, id, rows = 4, ...props },
  ref
) {
  const autoId = React.useId();
  const fieldId = id ?? autoId;
  const describedBy = error ? fieldId + "-error" : hint ? fieldId + "-hint" : undefined;

  return (
    <FieldShell id={fieldId} label={label} hint={hint} error={error} className={wrapperClassName}>
      <textarea
        ref={ref}
        id={fieldId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(fieldBase, "min-h-[96px] resize-y px-4 py-3", className)}
        {...props}
      />
    </FieldShell>
  );
});

export default Input;