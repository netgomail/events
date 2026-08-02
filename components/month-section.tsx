import { EventCard } from "@/components/event-card";
import type { MonthGroup } from "@/lib/events-query";
import { formatMonthHeading, pluralEvents } from "@/lib/time";

export function MonthSection({ group }: { group: MonthGroup }) {
  return (
    <section>
      <div className="sticky top-0 z-10 mb-2 bg-background/95 px-1 py-2 backdrop-blur">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-foreground">
            {formatMonthHeading(group.date)}
          </h2>
          <span className="w-fit shrink-0 whitespace-nowrap rounded-md border border-border-subtle px-2 py-0.5 text-xs font-normal text-muted">
            {group.events.length} {pluralEvents(group.events.length)}
          </span>
          <div className="ml-2 h-px flex-1 bg-border-subtle" />
        </div>
      </div>
      <div className="space-y-1.5">
        {group.events.map((event) => (
          <EventCard key={event.id} event={event} />
        ))}
      </div>
    </section>
  );
}
