import Link from "next/link";
import {
  ClockIcon,
  MapPinIcon,
  RadioIcon,
  UserIcon,
  UsersIcon,
  VideoIcon,
} from "@/components/icons";
import type { EventListItem } from "@/lib/events-query";
import { organStyle } from "@/lib/organ-style";
import {
  formatDayNumber,
  formatMonthShort,
  formatTime,
  formatWeekday,
  relativeFromNow,
} from "@/lib/time";

export function EventCard({ event }: { event: EventListItem }) {
  const accent = organStyle(event.organCode);
  const attendees = event.attendees ?? [];
  const tint = { backgroundColor: accent.tint, color: accent.text };
  const relative = relativeFromNow(event.startsAt);
  const time = (
    <span className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-foreground tabular-nums">
      <ClockIcon className="size-3.5 text-muted" />
      {formatTime(event.startsAt)}
      {event.endsAt && `–${formatTime(event.endsAt)}`}
    </span>
  );

  return (
    <article>
      <Link
        href={`/events/${event.id}`}
        className="group flex items-center gap-2.5 rounded-xl border border-border-subtle bg-white p-2.5 shadow-xs transition-colors hover:border-accent/50 sm:gap-3.5 sm:pr-4"
      >
        <time
          dateTime={event.startsAt.toISOString()}
          style={tint}
          className="flex w-16 shrink-0 flex-col items-center justify-center rounded-lg py-1.5 font-medium tabular-nums sm:w-18"
        >
          <span className="text-[10px] font-semibold tracking-wider">
            {formatMonthShort(event.startsAt)}
          </span>
          <span className="text-[22px] leading-6 font-bold">{formatDayNumber(event.startsAt)}</span>
          <span className="text-[10px] sm:text-[11px]">{formatWeekday(event.startsAt)}</span>
        </time>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:flex-nowrap font-medium">
            <span
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-1.5 py-0.5"
              style={tint}
            >
              <span className="size-1.5 rounded-full" style={{ backgroundColor: accent.stripe }} />
              {event.organName}
            </span>
            {event.mediaCoverage && (
              <span title="СМИ" className="flex items-center gap-1 text-purple-800">
                <VideoIcon />
                <span className="hidden sm:inline">СМИ</span>
              </span>
            )}
            {event.techSupport && (
              <span title="Трансляция" className="flex items-center gap-1 text-teal-800">
                <RadioIcon />
                <span className="hidden sm:inline">Трансляция</span>
              </span>
            )}
            <span className="hidden min-w-0 truncate text-xs text-muted sm:block" title="Проводит">
              <span className="font-medium text-foreground">{event.chair}</span>
              {event.chairPosition && ` — ${event.chairPosition}`}
            </span>
            <span className="ml-auto hidden items-center gap-3 sm:flex">
              {relative && <span className="whitespace-nowrap text-accent">{relative}</span>}
              {time}
            </span>
          </div>
          <h3 className="line-clamp-2 text-[15px] leading-5 font-semibold wrap-anywhere group-hover:text-accent">
            {event.agenda}
          </h3>
          <div className="flex items-center gap-2 text-xs text-muted sm:hidden">
            {time}
            <span className="truncate">{event.chair}</span>
          </div>
          <div className="flex items-center gap-x-4 text-xs text-muted">
            {event.venue && (
              <span className="flex min-w-0 items-center gap-1 sm:shrink-[0.5]" title={event.venue}>
                <MapPinIcon className="size-3.5 shrink-0" />
                <span className="line-clamp-2 wrap-anywhere sm:line-clamp-1">{event.venue}</span>
              </span>
            )}
            {event.responsible && (
              <span
                className="hidden max-w-[24%] min-w-0 items-center gap-1 sm:flex"
                title={`Ответственный — ${event.responsible}`}
              >
                <UserIcon className="size-3.5 shrink-0" />
                <span className="truncate">{event.responsible}</span>
              </span>
            )}
            {attendees.length > 0 && (
              <span
                className="hidden max-w-[32%] min-w-0 items-center gap-1 sm:flex"
                title={attendees.join(", ")}
              >
                <UsersIcon className="size-3.5 shrink-0" />
                <span className="truncate">{attendees[0]}</span>
                {attendees.length > 1 && <span>+{attendees.length - 1}</span>}
              </span>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}
