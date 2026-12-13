/**
 * Иконки в карточке нарисованы здесь, а не подтянуты из lucide-react:
 * их пять штук, а лишняя зависимость тянется в образ и в клиентский бандл.
 * Контуры взяты 1-в-1 из lucide, поэтому выглядят так же.
 */
type IconProps = { className?: string };

const BASE = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

export function SearchIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="m21 21-4.34-4.34" />
      <circle cx="11" cy="11" r="8" />
    </svg>
  );
}

/** Воронка из lucide-filter. */
export function FilterIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M3 4h18l-7 8v6l-4 2v-8z" />
    </svg>
  );
}

export function ChevronIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function ClockIcon({ className = "h-3 w-3" }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M12 6v6l4 2" />
      <circle cx="12" cy="12" r="10" />
    </svg>
  );
}

export function MapPinIcon({ className = "h-3 w-3" }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

export function UserIcon({ className = "h-3 w-3" }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

/** Присутствующие — две фигуры, чтобы не путать с одиночным «ответственный». */
export function UsersIcon({ className = "h-3 w-3" }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

/** Трансляция — «расходящиеся волны» из lucide-radio. */
export function RadioIcon({ className = "h-3 w-3" }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M16.247 7.761a6 6 0 0 1 0 8.478" />
      <path d="M19.075 4.933a10 10 0 0 1 0 14.134" />
      <path d="M4.925 19.067a10 10 0 0 1 0-14.134" />
      <path d="M7.753 16.239a6 6 0 0 1 0-8.478" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  );
}

/** СМИ — видеокамера из lucide-video. */
export function VideoIcon({ className = "h-3 w-3" }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5" />
      <rect x="2" y="6" width="14" height="12" rx="2" />
    </svg>
  );
}

export function CalendarIcon({ className = "size-5" }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M7 3v4m10-4v4M3 10h18M8 14h2m4 0h2m-8 3h2" />
    </svg>
  );
}

export function PlusIcon({ className = "size-5" }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M5 12h14M12 5v14" />
    </svg>
  );
}

export function PrinterIcon({ className = "size-4" }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zm10-3h1" />
    </svg>
  );
}

export function ListIcon({ className = "size-5" }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5" />
    </svg>
  );
}

export function TableIcon({ className = "size-5" }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18M3 14h18M10 9v11" />
    </svg>
  );
}

export function LogoutIcon({ className = "size-5" }: IconProps) {
  return <svg {...BASE} className={className}>
    <path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M15 7l5 5-5 5M20 12H9" />
  </svg>;
}

export function EditIcon({ className = "size-4" }: IconProps) {
  return <svg {...BASE} className={className}>
    <path d="m4 16 12-12a3 3 0 0 1 4 4L8 20l-5 1zM14 6l4 4" />
  </svg>;
}

export function TrashIcon({ className = "size-4" }: IconProps) {
  return <svg {...BASE} className={className}>
    <path d="M3 6h18M9 6V3h6v3M5 6l1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14M10 10v7m4-7v7"/>
  </svg>;
}
