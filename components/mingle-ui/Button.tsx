import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";
import Spinner from "./Spinner";

/**
 * Стили кнопки вынесены отдельно, чтобы их можно было применить и к ссылке:
 *   <Link href="/x" className={buttonVariants({ variant: "primary" })}>...</Link>
 */
export const buttonVariants = cva(
  [
    "relative inline-flex items-center justify-center gap-2 whitespace-nowrap select-none",
    "font-semibold leading-none",
    "transition-[background-color,border-color,color,box-shadow,transform,filter]",
    "duration-[var(--mingle-duration-fast)] ease-[var(--mingle-ease-standard)]",
    "active:scale-[0.98]",
    "focus-visible:outline-none focus-visible:ring-2",
    "focus-visible:ring-[color:var(--mingle-focus-ring)]",
    "focus-visible:ring-offset-2 focus-visible:ring-offset-[color:var(--mingle-background)]",
    "disabled:cursor-not-allowed disabled:active:scale-100",
  ],
  {
    variants: {
      variant: {
        primary: [
          "bg-[color:var(--mingle-primary)] text-[color:var(--mingle-primary-foreground)]",
          "shadow-[shadow:var(--mingle-shadow-sm)]",
          "hover:bg-[color:var(--mingle-primary-hover)] active:bg-[color:var(--mingle-primary-active)]",
        ],
        secondary: [
          "bg-[color:var(--mingle-surface)] text-[color:var(--mingle-text-primary)]",
          "border border-[color:var(--mingle-border-strong)]",
          "hover:bg-[color:var(--mingle-surface-hover)] active:bg-[color:var(--mingle-surface-active)]",
        ],
        soft: [
          "bg-[color:var(--mingle-primary-soft)] text-[color:var(--mingle-primary-text)]",
          "hover:brightness-[0.97] active:brightness-[0.94]",
        ],
        ghost: [
          "bg-transparent text-[color:var(--mingle-text-secondary)]",
          "hover:bg-[color:var(--mingle-surface-hover)] hover:text-[color:var(--mingle-text-primary)]",
          "active:bg-[color:var(--mingle-surface-active)]",
        ],
        danger: [
          "bg-[color:var(--mingle-danger)] text-[color:var(--mingle-text-inverse)]",
          "hover:brightness-95 active:brightness-90",
        ],
      },
      size: {
        /** 44px — минимальная сенсорная область */
        sm: "min-h-[var(--mingle-touch-min)] px-4 text-[length:var(--mingle-text-14)] rounded-[var(--mingle-radius-md)]",
        /** 48px — стандартная кнопка */
        md: "min-h-[var(--mingle-control-height)] px-5 text-[length:var(--mingle-text-15)] rounded-[var(--mingle-radius-md)]",
        lg: "min-h-[56px] px-6 text-[length:var(--mingle-text-16)] rounded-[var(--mingle-radius-lg)]",
        /** квадратная кнопка-иконка 44x44 */
        icon: "h-[var(--mingle-touch-min)] w-[var(--mingle-touch-min)] rounded-[var(--mingle-radius-full)] p-0 text-[length:var(--mingle-text-16)]",
      },
      fullWidth: {
        true: "w-full",
        false: "",
      },
    },
    defaultVariants: { variant: "primary", size: "md", fullWidth: false },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Показывает спиннер и блокирует нажатия */
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variant,
    size,
    fullWidth,
    loading = false,
    disabled,
    leftIcon,
    rightIcon,
    type = "button",
    children,
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        buttonVariants({ variant, size, fullWidth }),
        loading ? "disabled:opacity-100" : "disabled:opacity-60",
        className
      )}
      {...props}
    >
      {loading ? <Spinner size="sm" decorative className="text-current" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  );
});

export default Button;