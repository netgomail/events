import { cookies } from "next/headers";
import { AutoRefresh } from "@/components/auto-refresh";
import { DaySection } from "@/components/day-section";
import { EventFilters } from "@/components/event-filters";
import { EventsTable } from "@/components/events-table";
import { Pagination } from "@/components/pagination";
import { PrintButton } from "@/components/print-button";
import { SiteHeader } from "@/components/site-header";
import { ViewToggle } from "@/components/view-toggle";
import {
  groupByDay,
  listActiveVenues,
  listEvents,
  listOrgans,
} from "@/lib/events-query";
import { buildQuery, parseFilters, type RawSearchParams } from "@/lib/filters";
import { formatUpdatedAt } from "@/lib/time";
import { normalizeView, VIEW_COOKIE } from "@/lib/view-preference";

/** Данные меняются администратором в течение дня — кэшировать страницу нельзя. */
export const dynamic = "force-dynamic";

export default async function CurrentEventsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const cookieStore = await cookies();
  const view =
    filters.view ?? normalizeView(cookieStore.get(VIEW_COOKIE)?.value) ?? "cards";

  const [{ items, total, pageCount }, organs, venues] = await Promise.all([
    listEvents(filters, "upcoming"),
    listOrgans(),
    listActiveVenues(),
  ]);

  const groups = groupByDay(items);

  // Подписка должна учитывать выбранные фильтры, но не листалку и вид.
  const calendarQuery = buildQuery(filters, { page: undefined, view: undefined });

  return (
    <>
      <AutoRefresh />
      <SiteHeader active="current" />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-4 px-4 py-4 sm:px-6 sm:py-6">
        <EventFilters organs={organs} venues={venues} total={total} />

        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted">
            Обновлено: {formatUpdatedAt(new Date())}
          </p>
          <div className="flex items-center gap-2">
            <a
              href={`/api/calendar.ics${calendarQuery}`}
              className="rounded-md border border-border-subtle bg-surface px-3 py-1 text-sm text-muted hover:border-accent hover:text-accent"
              title="Подписка для Outlook, Яндекс Календаря и других клиентов"
            >
              Подписаться на календарь
            </a>
            <PrintButton />
            <ViewToggle current={view} />
          </div>
        </div>

        {items.length === 0 ? (
          <p className="rounded-lg border border-border-subtle bg-surface p-8 text-center text-muted">
            Предстоящих мероприятий не найдено.
          </p>
        ) : view === "table" ? (
          <EventsTable events={items} />
        ) : (
          <>
            <div className="space-y-5 print:hidden">
              {groups.map((group) => (
                <DaySection key={group.key} group={group} />
              ))}
            </div>
            {/* На бумаге привычнее сводная таблица, а не карточки. */}
            <div className="hidden print:block">
              <EventsTable events={items} />
            </div>
          </>
        )}

        <Pagination
          pathname="/"
          params={params}
          page={filters.page}
          pageCount={pageCount}
        />
      </main>

      <footer className="border-t border-border-subtle py-4 text-center text-xs text-muted">
        Администрация города Губкинского, {new Date().getFullYear()}
      </footer>
    </>
  );
}
