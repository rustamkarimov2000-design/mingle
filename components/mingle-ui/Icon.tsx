import {
  ArrowLeft, Ban, BadgeCheck, Bell, CalendarDays, Camera, Check, ChevronDown, ChevronRight,
  Ellipsis, Flag, Flame, Heart, HeartHandshake, House, Image as ImageIcon, LogOut, Mail,
  MapPin, Menu, MessageCircle, Moon, PartyPopper, Pencil, Plus, Search, Send, Settings,
  Share2, ShieldCheck, Sparkles, SlidersHorizontal, Sun, Trash2, TriangleAlert, User, Users, X, RotateCcw,
  type LucideIcon,
} from "lucide-react";

/**
 * Единый набор иконок Mingle (линейные SVG из lucide-react, он уже установлен).
 * Использование: <Icon name="home" /> или <Icon name="bell" size={24} label="Уведомления" />
 */
export const ICONS = {
  // навигация
  home: House,            // Главная
  discover: Flame,        // Смотреть людей
  matches: HeartHandshake,// Мэтчи
  likes: Heart,           // Лайки
  people: Users,          // Люди
  events: PartyPopper,    // События
  messages: MessageCircle,// Сообщения
  profile: User,          // Мой профиль
  admin: ShieldCheck,     // Админка
  // действия и интерфейс
  bell: Bell,
  search: Search,
  sun: Sun,
  moon: Moon,
  logout: LogOut,
  plus: Plus,
  close: X,
  settings: Settings,
  more: Ellipsis,
  menu: Menu,
  check: Check,
  ai: Sparkles,
  camera: Camera,
  image: ImageIcon,
  send: Send,
  edit: Pencil,
  trash: Trash2,
  verified: BadgeCheck,
  pin: MapPin,
  calendar: CalendarDays,
  mail: Mail,
  flag: Flag,
  block: Ban,
  share: Share2,
  back: ArrowLeft,
  chevronDown: ChevronDown,
  chevronRight: ChevronRight,
  // C1
  filters: SlidersHorizontal,
  refresh: RotateCcw,
  alert: TriangleAlert,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

export interface IconProps extends Omit<React.SVGProps<SVGSVGElement>, "ref" | "name"> {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  /** Подпись для скринридеров. Без неё иконка считается декоративной. */
  label?: string;
}

export default function Icon({ name, size = 20, strokeWidth = 2, label, className, ...props }: IconProps) {
  const Component = ICONS[name];
  return (
    <Component
      width={size}
      height={size}
      strokeWidth={strokeWidth}
      className={className}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
      {...props}
    />
  );
}
