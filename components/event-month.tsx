import type { MonthGroup } from "@/lib/events-query";
import { formatMonthHeading } from "@/lib/time";

export function EventMonth({ group, children }: { group: MonthGroup; children: React.ReactNode }) {
  return (
    <section>
      <div className="sticky top-0 z-10 flex items-center gap-3 bg-background/95 py-2 backdrop-blur">
        <h2 className="text-[15px] font-semibold">{formatMonthHeading(group.date)}</h2>
        <span
          className="rounded-md bg-slate-200/70 px-2 text-xs font-medium text-muted tabular-nums"
          title="На этой странице"
        >
          {group.events.length}
        </span>
        <span className="h-px flex-1 bg-border-subtle" />
      </div>
      {children}
    </section>
  );
}
