import { EventCard } from "@/components/event-card";
import type { DayGroup } from "@/lib/events-query";
import { formatDayHeading } from "@/lib/time";
import { dayKey } from "@/lib/time";

function isToday(date: Date): boolean {
  return dayKey(date) === dayKey(new Date());
}

export function DaySection({ group }: { group: DayGroup }) {
  const today = isToday(group.date);

  return (
    <section>
      <h2 className="sticky top-0 z-10 -mx-1 mb-2 bg-background/95 px-1 py-2 text-sm font-semibold backdrop-blur">
        <span className="first-letter:uppercase">
          {formatDayHeading(group.date)}
        </span>
        {today && (
          <span className="ml-2 rounded bg-accent px-1.5 py-0.5 text-[11px] font-medium text-white">
            сегодня
          </span>
        )}
        <span className="ml-2 text-xs font-normal text-muted tabular-nums">
          {group.events.length}
        </span>
      </h2>
      <div className="space-y-2">
        {group.events.map((event) => (
          <EventCard key={event.id} event={event} />
        ))}
      </div>
    </section>
  );
}
