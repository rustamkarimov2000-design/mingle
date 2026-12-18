import * as React from "react";
import { cn } from "@/lib/cn";

export interface EmptyStateProps {
  /** Эмодзи или SVG-иконка */
  icon?: React.ReactNode;
  title: string;
  description?: string;
  /** Например, <Button>Создать</Button> */
  action?: React.ReactNode;
  className?: string;
}

export default function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-10 text-center", className)}>
      {icon && (
        <div
          aria-hidden="true"
          className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[color:var(--mingle-primary-soft)] text-3xl text-[color:var(--mingle-primary-text)]"
        >
          {icon}
        </div>
      )}
      <h3 className="text-[length:var(--mingle-text-18)] font-bold text-[color:var(--mingle-text-primary)]">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-[length:var(--mingle-text-14)] leading-relaxed text-[color:var(--mingle-text-secondary)]">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}