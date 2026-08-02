import { cookies } from "next/headers";
import { AutoRefresh } from "@/components/auto-refresh";
import { MonthSection } from "@/components/month-section";
import { ListToolbar } from "@/components/list-toolbar";
import { EventsTable } from "@/components/events-table";
import { Pagination } from "@/components/pagination";
import { PrintButton } from "@/components/print-button";
import { SiteHeader } from "@/components/site-header";
import { ViewToggle } from "@/components/view-toggle";
import {
  attachAttendees,
  groupByMonth,
  listActiveVenues,
  listEvents,
  listOrgans,
} from "@/lib/events-query";
import { parseFilters, type RawSearchParams } from "@/lib/filters";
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

  // Присутствующие нужны и таблице, и карточкам, поэтому подтягиваем их
  // до группировки — иначе карточки получили бы items без этого поля.
  const rows = await attachAttendees(items);
  const groups = groupByMonth(rows);

  return (
    <>
      <AutoRefresh />
      <SiteHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-4 px-4 py-4 sm:px-6 sm:py-6">
        <ListToolbar
          active="current"
          organs={organs}
          venues={venues}
          total={total}
        />

        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted">
            Обновлено: {formatUpdatedAt(new Date())}
          </p>
          <div className="flex items-center gap-2">
            <PrintButton />
            <ViewToggle current={view} />
          </div>
        </div>

        {items.length === 0 ? (
          <p className="rounded-lg border border-border-subtle bg-surface p-8 text-center text-muted">
            Предстоящих мероприятий не найдено.
          </p>
        ) : view === "table" ? (
          <EventsTable events={rows} showAttendees />
        ) : (
          <>
            <div className="space-y-5 print:hidden">
              {groups.map((group) => (
                <MonthSection key={group.key} group={group} />
              ))}
            </div>
            {/* На бумаге привычнее сводная таблица, а не карточки. */}
            <div className="hidden print:block">
              <EventsTable events={rows} showAttendees />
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
