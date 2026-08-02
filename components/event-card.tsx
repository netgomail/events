import Link from "next/link";
import type { EventListItem } from "@/lib/events-query";
import { organStyle } from "@/lib/organ-style";
import { formatTime } from "@/lib/time";

function Badge({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <span
      title={title}
      className="inline-flex items-center gap-1 rounded border border-border-subtle bg-background px-1.5 py-0.5 text-[11px] font-medium text-muted"
    >
      {children}
    </span>
  );
}

export function EventCard({ event }: { event: EventListItem }) {
  const accent = organStyle(event.organCode);

  return (
    <article
      className="print-keep relative flex gap-3 rounded-lg border border-border-subtle bg-surface p-3 pl-4 shadow-sm transition-shadow hover:shadow-md sm:gap-5 sm:p-4 sm:pl-5"
      style={{ borderLeft: `4px solid ${accent.stripe}` }}
    >
      {/* Время — самый частый вопрос к этой таблице, поэтому крупно и слева. */}
      <div className="w-16 shrink-0 pt-0.5 sm:w-20">
        <div className="text-lg font-semibold tabular-nums leading-none sm:text-xl">
          {formatTime(event.startsAt)}
        </div>
        {event.endsAt && (
          <div className="mt-1 text-xs tabular-nums text-muted">
            до {formatTime(event.endsAt)}
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <Link
          href={`/events/${event.id}`}
          className="block text-[15px] font-medium leading-snug text-foreground hover:text-accent hover:underline"
        >
          {/* Повестка часто нумерованным списком — переводы строк значимы. */}
          <span className="whitespace-pre-line">{event.agenda}</span>
        </Link>

        <dl className="mt-2 grid gap-x-6 gap-y-1 text-[13px] text-muted sm:grid-cols-2">
          <div className="flex gap-1.5">
            <dt className="shrink-0">Проводит:</dt>
            <dd className="min-w-0 text-foreground">
              {event.chair}
              {event.chairPosition && (
                <span className="block text-xs text-muted">
                  {event.chairPosition}
                </span>
              )}
            </dd>
          </div>
          {event.venue && (
            <div className="flex gap-1.5">
              <dt className="shrink-0">Место:</dt>
              <dd className="min-w-0 text-foreground">{event.venue}</dd>
            </div>
          )}
          {event.responsible && (
            <div className="flex gap-1.5">
              <dt className="shrink-0">Ответственный:</dt>
              <dd className="min-w-0 text-foreground">{event.responsible}</dd>
            </div>
          )}
        </dl>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span
            className="inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium"
            style={{ backgroundColor: accent.tint, color: accent.text }}
          >
            {event.organName}
          </span>
          {event.mediaCoverage && (
            <Badge title="Средства массовой информации, видео- и фотосъёмка">
              СМИ
            </Badge>
          )}
          {event.techSupport && (
            <Badge title="Звуковая и видеотрансляция">Трансляция</Badge>
          )}
        </div>
      </div>
    </article>
  );
}
