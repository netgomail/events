import type { EventListItem } from "@/lib/events-query";
import { organStyle } from "@/lib/organ-style";
import { formatLegacyDate, formatTimeRange } from "@/lib/time";

/**
 * Классический вид: те же девять колонок, что в старом плане — сотрудники
 * годами сверяются именно по ним, и печатается план тоже в этом виде.
 */
const COLUMNS = [
  "№",
  "ФИО руководителя / орган",
  "Повестка дня",
  "Дата и время",
  "Место проведения",
  "Ответственный",
  "Присутствующие",
  "СМИ",
  "Трансляция",
];

export function PrintedPlan({ events }: { events: EventListItem[] }) {
  return (
    <div className="print-only">
      <table className="w-full wrap-anywhere border-collapse text-[13px]">
        <thead className="bg-slate-200 text-left">
          <tr>
            {COLUMNS.map((column) => (
              <th
                key={column}
                scope="col"
                className="border border-border-subtle px-2 py-2 font-semibold"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {events.map((event, index) => {
            const accent = organStyle(event.organCode);
            return (
              <tr
                key={event.id}
                className="print-keep align-top"
                style={{ backgroundColor: accent.row }}
              >
                <td className="border border-border-subtle px-2 py-1.5 text-center tabular-nums">
                  {index + 1}
                </td>
                <td className="border border-border-subtle px-2 py-1.5">
                  {event.chair}
                  {event.chairPosition && (
                    <span className="block text-xs text-muted">{event.chairPosition}</span>
                  )}
                </td>
                <td className="w-[28%] border border-border-subtle px-2 py-1.5">
                  <span className="whitespace-pre-line">{event.agenda}</span>
                </td>
                <td className="whitespace-nowrap border border-border-subtle px-2 py-1.5 text-center tabular-nums">
                  {formatLegacyDate(event.startsAt)}
                  <span className="block text-xs">
                    {formatTimeRange(event.startsAt, event.endsAt)}
                  </span>
                </td>
                <td className="border border-border-subtle px-2 py-1.5">{event.venue ?? "—"}</td>
                <td className="border border-border-subtle px-2 py-1.5">
                  {event.responsible ?? "—"}
                </td>
                <td className="border border-border-subtle px-2 py-1.5">
                  {event.attendees?.length ? event.attendees.join("; ") : "—"}
                </td>
                <td className="border border-border-subtle px-2 py-1.5 text-center">
                  {event.mediaCoverage ? "Да" : "Нет"}
                </td>
                <td className="border border-border-subtle px-2 py-1.5 text-center">
                  {event.techSupport ? "Да" : "Нет"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
