import { cn } from "@/lib/cn";

const SIZES = {
  xs: { box: "h-6 w-6", text: "text-[length:var(--mingle-text-12)]", dot: "h-2 w-2", letters: 1 },
  sm: { box: "h-8 w-8", text: "text-[length:var(--mingle-text-12)]", dot: "h-2.5 w-2.5", letters: 1 },
  md: { box: "h-10 w-10", text: "text-[length:var(--mingle-text-14)]", dot: "h-3 w-3", letters: 2 },
  lg: { box: "h-14 w-14", text: "text-[length:var(--mingle-text-18)]", dot: "h-3.5 w-3.5", letters: 2 },
  xl: { box: "h-24 w-24", text: "text-[length:var(--mingle-text-32)]", dot: "h-5 w-5", letters: 2 },
} as const;

function getInitials(name: string | undefined, count: number) {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const letters =
    parts.length === 1 ? parts[0].slice(0, count) : parts.slice(0, count).map((p) => p[0]).join("");
  return letters.toUpperCase();
}

export interface AvatarProps {
  src?: string | null;
  name?: string;
  size?: keyof typeof SIZES;
  /** Зелёная точка «онлайн» */
  online?: boolean;
  className?: string;
}

/**
 * Фото рисуется фоном поверх инициалов: если ссылки нет или фото не загрузилось,
 * остаются чистые инициалы (без значка «сломанной картинки»).
 */
export default function Avatar({ src, name, size = "md", online = false, className }: AvatarProps) {
  const s = SIZES[size];
  return (
    <span
      role="img"
      aria-label={name || "Пользователь"}
      className={cn("relative inline-flex shrink-0", s.box, className)}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex h-full w-full items-center justify-center overflow-hidden rounded-full",
          "bg-[color:var(--mingle-primary-soft)] font-bold text-[color:var(--mingle-primary-text)]",
          s.text
        )}
      >
        {getInitials(name, s.letters)}
      </span>
      {src && (
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-cover bg-center"
          style={{ backgroundImage: "url(" + JSON.stringify(src) + ")" }}
        />
      )}
      {online && (
        <span
          aria-label="В сети"
          className={cn(
            "absolute bottom-0 right-0 rounded-full border-2",
            "border-[color:var(--mingle-online-ring)] bg-[color:var(--mingle-online)]",
            s.dot
          )}
        />
      )}
    </span>
  );
}