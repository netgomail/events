import { cookies } from "next/headers";
import { AutoRefresh } from "@/components/auto-refresh";
import { EventCard } from "@/components/event-card";
import { EventsTable } from "@/components/events-table";
import { CalendarIcon, PlusIcon } from "@/components/icons";
import { Pagination } from "@/components/pagination";
import { PlanControls } from "@/components/plan-controls";
import { SiteHeader } from "@/components/site-header";
import {
  attachAttendees,
  groupByMonth,
  listActiveVenues,
  listEventDays,
  listEvents,
  listOrgans,
  listParticipantGroups,
} from "@/lib/events-query";
import { hasActiveFilters, parseFilters, type RawSearchParams } from "@/lib/filters";
import { dayKey, formatMonthHeading, formatTime, pluralEvents } from "@/lib/time";
import { normalizeView, VIEW_COOKIE } from "@/lib/view-preference";

export async function EventPlan({
  params,
  archive = false,
}: {
  params: RawSearchParams;
  archive?: boolean;
}) {
  const filters = parseFilters(params);
  const view = filters.view ?? normalizeView((await cookies()).get(VIEW_COOKIE)?.value) ?? "cards";
  const now = new Date();
  const today = dayKey(now);
  const { from, to } = filters;
  // Ссылка на конкретный период должна работать и после его окончания.
  const allDates = Boolean(from && to);
  const scope = allDates ? "all" : archive ? "past" : "upcoming";

  const [result, organs, venues, groups, days] = await Promise.all([
    listEvents(filters, scope, { ascending: !archive }),
    listOrgans(),
    listActiveVenues(),
    listParticipantGroups(),
    listEventDays(filters),
  ]);
  const rows = await attachAttendees(result.items);
  const month = (from || to || (archive && rows.length ? dayKey(rows[0].startsAt) : today)).slice(
    0,
    7,
  );
  const table = <EventsTable events={rows} showAttendees />;

  return (
    <>
      <AutoRefresh />
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-4 sm:px-6 sm:py-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight sm:text-[28px] sm:leading-tight">
            План мероприятий
          </h1>
          <a
            href="/admin/events/new"
            aria-label="Добавить мероприятие"
            className="primary no-print min-h-11 max-sm:px-3"
          >
            <PlusIcon /> <span className="hidden sm:inline">Добавить мероприятие</span>
          </a>
        </div>
        <PlanControls
          filters={filters}
          organs={organs}
          venues={venues}
          groups={groups}
          days={days}
          today={today}
          month={month}
          view={view}
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
            <span role="status">
              {result.total} {pluralEvents(result.total)}
            </span>
            <span className="text-xs">Обновлено в {formatTime(now)} · UTC+5</span>
          </div>
          {!rows.length ? (
            <div className="panel px-4 py-12 text-center">
              <CalendarIcon className="mx-auto mb-3 size-8 text-accent" />
              <h2 className="font-semibold">
                {from && to && from > to ? "Начальная дата позже конечной" : "Мероприятий нет"}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {hasActiveFilters(filters)
                  ? "Выберите другую дату или сбросьте фильтры."
                  : "Здесь появятся опубликованные мероприятия."}
              </p>
            </div>
          ) : view === "table" ? (
            table
          ) : (
            <>
              <div className="space-y-3 print:hidden">
                {groupByMonth(rows).map((group) => (
                  <section key={group.key}>
                    <div className="sticky top-0 z-10 flex items-center gap-3 bg-background/95 py-2 backdrop-blur">
                      <h2 className="text-[15px] font-semibold">
                        {formatMonthHeading(group.date)}
                      </h2>
                      <span
                        className="rounded-md bg-slate-200/70 px-2 text-xs font-medium text-muted tabular-nums"
                        title="На этой странице"
                      >
                        {group.events.length}
                      </span>
                      <span className="h-px flex-1 bg-border-subtle" />
                    </div>
                    <div className="space-y-1.5">
                      {group.events.map((event) => (
                        <EventCard key={event.id} event={event} />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
              <div className="hidden print:block">{table}</div>
            </>
          )}
          <div className="mt-4">
            <Pagination
              pathname={archive ? "/archive" : "/"}
              params={params}
              page={filters.page}
              pageCount={result.pageCount}
            />
          </div>
        </PlanControls>
      </main>
    </>
  );
}
