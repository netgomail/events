import Link from "next/link";
import { MapPinIcon, RadioIcon, UserIcon, UsersIcon, VideoIcon } from "@/components/icons";
import type { EventListItem } from "@/lib/events-query";
import { organStyle } from "@/lib/organ-style";
import {
  formatDayNumber,
  formatMonthShort,
  formatTime,
  formatWeekday,
  relativeFromNow,
} from "@/lib/time";

export function EventCard({
  event,
  href = `/events/${event.id}`,
  actions,
}: {
  event: EventListItem;
  href?: string;
  actions?: React.ReactNode;
}) {
  const accent = organStyle(event.organCode);
  const attendees = event.attendees ?? [];
  const tint = { backgroundColor: accent.tint, color: accent.text };
  const relative = relativeFromNow(event.startsAt);
  return (
    <article className="rounded-xl border border-border-subtle bg-white shadow-xs transition-colors hover:border-accent/50 lg:flex lg:items-center">
      <Link
        href={href}
        className="group flex min-w-0 flex-1 items-center gap-2.5 rounded-xl p-2.5 sm:gap-3.5 sm:pr-4"
      >
        <time
          dateTime={event.startsAt.toISOString()}
          style={tint}
          className="flex w-21 shrink-0 flex-col items-center justify-center rounded-lg py-1.5 font-medium tabular-nums sm:w-26"
        >
          <span className="flex items-baseline gap-1 text-[11px] font-semibold">
            <span className="text-xl leading-5 font-bold">{formatDayNumber(event.startsAt)}</span>
            {formatMonthShort(event.startsAt)}
          </span>
          <span className="text-[11px] leading-4">{formatWeekday(event.startsAt)}</span>
          <span className="mt-1 text-xs leading-4 font-bold sm:text-[13px]">
            {formatTime(event.startsAt)}
            {event.endsAt && `–${formatTime(event.endsAt)}`}
          </span>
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
            {relative && <span className="ml-auto shrink-0 text-accent">{relative}</span>}
          </div>
          <h3 className="line-clamp-2 text-[15px] leading-5 font-semibold wrap-anywhere group-hover:text-accent">
            {event.agenda}
          </h3>
          <p className="truncate text-xs text-muted sm:hidden">{event.chair}</p>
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
      {actions}
    </article>
  );
}
