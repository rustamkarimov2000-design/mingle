"use client";

import * as React from "react";
import { cn } from "@/lib/cn";
import Icon from "./Icon";

const SIZES = {
  sm: "sm:max-w-sm",
  md: "sm:max-w-lg",
  lg: "sm:max-w-2xl",
} as const;

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: React.ReactNode;
  /** Кнопки внизу окна */
  footer?: React.ReactNode;
  size?: keyof typeof SIZES;
  /** Закрывать по клику на тёмный фон (по умолчанию да) */
  closeOnBackdrop?: boolean;
  hideCloseButton?: boolean;
  className?: string;
}

/**
 * Модальное окно на нативном <dialog>: браузер сам держит фокус внутри окна,
 * закрывает по Esc и отключает страницу под ним.
 * На телефоне открывается на весь экран, на компьютере по центру.
 * Чтобы при открытии фокус встал на поле ввода, добавьте ему атрибут data-autofocus.
 */
export default function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  closeOnBackdrop = true,
  hideCloseButton = false,
  className,
}: ModalProps) {
  const ref = React.useRef<HTMLDialogElement>(null);
  const pressedOnBackdrop = React.useRef(false);
  const titleId = React.useId();
  const descId = React.useId();

  // useLayoutEffect: окно открывается/закрывается до отрисовки кадра, без мигания
  React.useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // React-свойство autoFocus срабатывает, пока окно ещё закрыто, и браузер его сбрасывает.
      // Поэтому поле, которое нужно сфокусировать при открытии, помечайте атрибутом data-autofocus.
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Страница под окном не прокручивается
  React.useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      // Esc: окном управляет родитель, поэтому отменяем встроенное закрытие
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // Закрытие другим способом (например, form method="dialog")
      onClose={() => {
        if (open) onClose();
      }}
      onMouseDown={(e) => {
        pressedOnBackdrop.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (closeOnBackdrop && pressedOnBackdrop.current && e.target === e.currentTarget) onClose();
        pressedOnBackdrop.current = false;
      }}
      className={cn(
        "mingle-anim-modal mingle-anim-backdrop",
        // !m-auto / !m-0: иначе родитель с space-y-* или divide-y сдвигает окно (правило для соседних элементов сильнее)
        "!m-auto w-full p-0 overflow-hidden",
        "bg-[color:var(--mingle-surface)] text-[color:var(--mingle-text-primary)]",
        "border border-[color:var(--mingle-border)] rounded-[var(--mingle-radius-xl)]",
        "shadow-[shadow:var(--mingle-shadow-modal)]",
        "backdrop:bg-[color:var(--mingle-overlay,rgba(11,14,22,0.55))]",
        SIZES[size],
        // телефон: на весь экран
        "max-sm:!m-0 max-sm:h-[100dvh] max-sm:max-h-none max-sm:max-w-none max-sm:rounded-none max-sm:border-0",
        className
      )}
    >
      {open && (
        <div className="flex h-full max-h-[85vh] flex-col max-sm:max-h-none">
          <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-5 max-sm:pt-[calc(1rem+env(safe-area-inset-top))]">
            <div className="min-w-0">
              <h2 id={titleId} className="text-[length:var(--mingle-text-20)] font-bold leading-tight">
                {title}
              </h2>
              {description && (
                <p id={descId} className="mt-1 text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
                  {description}
                </p>
              )}
            </div>
            {!hideCloseButton && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть"
                className={cn(
                  "-mr-2 -mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full",
                  "text-[color:var(--mingle-text-secondary)] transition-colors duration-[var(--mingle-duration-fast)]",
                  "hover:bg-[color:var(--mingle-surface-hover)] hover:text-[color:var(--mingle-text-primary)]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--mingle-focus-ring)]"
                )}
              >
                <Icon name="close" size={22} />
              </button>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-2 text-[length:var(--mingle-text-15)]">{children}</div>

          {footer && (
            <div className="flex flex-col-reverse gap-2 border-t border-[color:var(--mingle-border)] px-5 py-4 sm:flex-row sm:justify-end max-sm:pb-[calc(1rem+env(safe-area-inset-bottom))]">
              {footer}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}