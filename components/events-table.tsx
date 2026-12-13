import Link from "next/link";
import type { MonthGroup } from "@/lib/events-query";
import { organStyle } from "@/lib/organ-style";
import {
  formatDayNumber,
  formatMonthHeading,
  formatMonthShort,
  formatTime,
  formatWeekday,
} from "@/lib/time";

export function EventsTable({ group }: { group: MonthGroup }) {
  return (
    <div className="overflow-clip rounded-xl border border-border-subtle bg-surface shadow-xs">
      <table className="w-full table-fixed border-separate border-spacing-0 text-left text-[13px] leading-snug">
        <caption className="sr-only">{formatMonthHeading(group.date)}</caption>
        <thead className="sticky top-[38px] z-[1] bg-[#eaf0f8] text-xs font-semibold text-slate-600">
          <tr>
            <th scope="col" className="w-27 px-3 py-3 sm:w-31 sm:px-4">
              Дата и время
            </th>
            <th scope="col" className="px-3 py-3">
              Мероприятие
            </th>
            <th scope="col" className="hidden w-[21%] px-3 py-3 sm:table-cell">
              Место
            </th>
            <th scope="col" className="hidden w-[22%] px-3 py-3 md:table-cell">
              Проводит
            </th>
          </tr>
        </thead>
        <tbody>
          {group.events.map((event) => {
            const accent = organStyle(event.organCode);
            return (
              <tr
                key={event.id}
                className="group relative transition-colors hover:bg-blue-50/60 focus-within:bg-blue-50/60 [&>td]:border-t [&>td]:border-border-subtle [&>td]:px-3 [&>td]:py-3"
              >
                <td className="tabular-nums sm:pl-4!">
                  <time
                    dateTime={event.startsAt.toISOString()}
                    title={formatWeekday(event.startsAt)}
                  >
                    <span className="block text-[13px] font-semibold">
                      {formatDayNumber(event.startsAt)}{" "}
                      {formatMonthShort(event.startsAt).toLowerCase()}
                    </span>
                    <span className="mt-0.5 block whitespace-nowrap text-xs font-medium text-muted">
                      {formatTime(event.startsAt)}
                      {event.endsAt && `–${formatTime(event.endsAt)}`}
                    </span>
                  </time>
                </td>
                <td>
                  <Link
                    href={`/events/${event.id}`}
                    className="block font-semibold wrap-anywhere after:absolute after:inset-0 group-hover:text-accent"
                  >
                    <span className="line-clamp-3">{event.agenda}</span>
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                    <span className="flex items-center gap-1.5 md:hidden">
                      <span
                        className="size-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: accent.stripe }}
                      />
                      <span className="line-clamp-1 wrap-anywhere">{event.chair}</span>
                    </span>
                    {event.venue && (
                      <span className="w-full wrap-anywhere sm:hidden">{event.venue}</span>
                    )}
                    {event.mediaCoverage && <span className="text-purple-800">СМИ</span>}
                    {event.techSupport && <span className="text-teal-800">Трансляция</span>}
                  </div>
                </td>
                <td className="hidden text-muted sm:table-cell">
                  <span className="line-clamp-3 wrap-anywhere">{event.venue ?? "—"}</span>
                </td>
                <td className="hidden md:table-cell">
                  <span className="line-clamp-2 font-medium wrap-anywhere">{event.chair}</span>
                  <span className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                    <span
                      className="size-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: accent.stripe }}
                    />
                    {event.organName}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
