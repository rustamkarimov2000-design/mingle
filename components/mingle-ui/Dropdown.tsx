"use client";

import * as React from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { cn } from "@/lib/cn";

/**
 * Выпадающее меню на @radix-ui/react-dropdown-menu (он уже установлен):
 * клавиатура, фокус и закрытие по Esc работают из коробки.
 *
 * <Dropdown>
 *   <DropdownTrigger asChild><Button variant="ghost">Меню</Button></DropdownTrigger>
 *   <DropdownContent>
 *     <DropdownItem onSelect={...}>Профиль</DropdownItem>
 *     <DropdownSeparator />
 *     <DropdownItem destructive>Выйти</DropdownItem>
 *   </DropdownContent>
 * </Dropdown>
 */
export const Dropdown = DropdownMenu.Root;
export const DropdownTrigger = DropdownMenu.Trigger;
export const DropdownGroup = DropdownMenu.Group;

export const DropdownContent = React.forwardRef<
  React.ComponentRef<typeof DropdownMenu.Content>,
  React.ComponentPropsWithoutRef<typeof DropdownMenu.Content> & {
    /** false — рисовать меню на месте, а не в конце страницы (нужно только для превью тем) */
    portal?: boolean;
  }
>(function DropdownContent({ className, sideOffset = 8, align = "end", portal = true, ...props }, ref) {
  const content = (
    <DropdownMenu.Content
      ref={ref}
      sideOffset={sideOffset}
      align={align}
      collisionPadding={12}
      className={cn(
        "mingle-anim-pop z-50 min-w-[220px] max-w-[calc(100vw-24px)] p-1.5",
        "rounded-[var(--mingle-radius-lg)] border border-[color:var(--mingle-border)]",
        "bg-[color:var(--mingle-surface)] text-[color:var(--mingle-text-primary)]",
        "shadow-[shadow:var(--mingle-shadow-dropdown)]",
        className
      )}
      {...props}
    />
  );
  return portal ? <DropdownMenu.Portal>{content}</DropdownMenu.Portal> : content;
});

export interface DropdownItemProps extends React.ComponentPropsWithoutRef<typeof DropdownMenu.Item> {
  /** Иконка слева (не работает вместе с asChild — тогда кладите иконку внутрь ссылки) */
  icon?: React.ReactNode;
  destructive?: boolean;
}

export const DropdownItem = React.forwardRef<React.ComponentRef<typeof DropdownMenu.Item>, DropdownItemProps>(
  function DropdownItem({ className, icon, destructive = false, asChild, children, ...props }, ref) {
    return (
      <DropdownMenu.Item
        ref={ref}
        asChild={asChild}
        className={cn(
          "flex min-h-[var(--mingle-touch-min)] cursor-pointer select-none items-center gap-3 px-3",
          "rounded-[var(--mingle-radius-sm)] text-[length:var(--mingle-text-15)] font-medium outline-none",
          "transition-colors duration-[var(--mingle-duration-fast)]",
          "data-[highlighted]:bg-[color:var(--mingle-surface-hover)]",
          "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
          destructive
            ? "text-[color:var(--mingle-danger)]"
            : "text-[color:var(--mingle-text-primary)]",
          className
        )}
        {...props}
      >
        {asChild ? (
          children
        ) : (
          <>
            {icon && (
              <span aria-hidden="true" className="flex shrink-0 items-center">
                {icon}
              </span>
            )}
            {children}
          </>
        )}
      </DropdownMenu.Item>
    );
  }
);

export const DropdownLabel = React.forwardRef<
  React.ComponentRef<typeof DropdownMenu.Label>,
  React.ComponentPropsWithoutRef<typeof DropdownMenu.Label>
>(function DropdownLabel({ className, ...props }, ref) {
  return (
    <DropdownMenu.Label
      ref={ref}
      className={cn(
        "px-3 py-2 text-[length:var(--mingle-text-13)] font-semibold text-[color:var(--mingle-text-secondary)]",
        className
      )}
      {...props}
    />
  );
});

export const DropdownSeparator = React.forwardRef<
  React.ComponentRef<typeof DropdownMenu.Separator>,
  React.ComponentPropsWithoutRef<typeof DropdownMenu.Separator>
>(function DropdownSeparator({ className, ...props }, ref) {
  return (
    <DropdownMenu.Separator
      ref={ref}
      className={cn("-mx-1.5 my-1.5 h-px bg-[color:var(--mingle-border)]", className)}
      {...props}
    />
  );
});