import { cn } from "@/lib/cn";

const SIZES = { sm: 16, md: 24, lg: 40 } as const;

interface SpinnerProps {
  size?: keyof typeof SIZES;
  /** Подпись для скринридеров */
  label?: string;
  /** true — спиннер внутри кнопки или рядом с текстом, скринридеру не озвучивается */
  decorative?: boolean;
  className?: string;
}

export default function Spinner({
  size = "md",
  label = "Загрузка",
  decorative = false,
  className,
}: SpinnerProps) {
  const px = SIZES[size];
  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 24 24"
      fill="none"
      role={decorative ? undefined : "status"}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? true : undefined}
      className={cn(
        "shrink-0 text-[color:var(--mingle-primary)] motion-safe:animate-spin motion-reduce:animate-pulse",
        className
      )}
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.2" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}