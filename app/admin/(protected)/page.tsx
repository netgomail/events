import Link from "next/link";
import { AdminEventRow } from "@/components/admin/admin-event-row";
import { AdminSearch } from "@/components/admin/admin-search";
import { Pagination } from "@/components/pagination";
import { EventMonth } from "@/components/event-month";
import { PlusIcon } from "@/components/icons";
import { listEvents, attachAttendees, groupByMonth, type Scope } from "@/lib/events-query";
import { parseFilters, type RawSearchParams } from "@/lib/filters";

export const dynamic = "force-dynamic";

const SCOPES: { value: Scope; label: string }[] = [
  { value: "upcoming", label: "Предстоящие" },
  { value: "past", label: "Прошедшие" },
  { value: "all", label: "Все" },
];

const STATUSES = [
  { value: "all", label: "Любой статус" },
  { value: "published", label: "Опубликованные" },
  { value: "draft", label: "Черновики" },
  { value: "cancelled", label: "Отменённые" },
] as const;

function single(params: RawSearchParams, key: string): string | undefined {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const params = await searchParams;
  const filters = parseFilters(params);

  const scope = (SCOPES.find((s) => s.value === single(params, "scope"))?.value ??
    "upcoming") as Scope;
  const status = STATUSES.find((s) => s.value === single(params, "status"))?.value ?? "all";

  const { items, total, pageCount } = await listEvents(filters, scope, {
    status,
    pageSize: 40,
  });

  const months = groupByMonth(await attachAttendees(items));
  const created = single(params, "created");
  const updated = single(params, "updated");
  const deleted = single(params, "deleted");

  function tabHref(next: Record<string, string>) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      const value1 = Array.isArray(value) ? value[0] : value;
      if (value1 && !["page", "created", "updated", "deleted"].includes(key))
        search.set(key, value1);
    }
    for (const [key, value] of Object.entries(next)) search.set(key, value);
    return `/admin?${search}`;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">Мероприятия</h1>
        <span className="rounded-md bg-slate-200/70 px-2 py-0.5 text-sm text-muted tabular-nums">
          {total}
        </span>
        <Link
          href="/admin/events/new"
          aria-label="Добавить мероприятие"
          className="primary ml-auto"
        >
          <PlusIcon />
          <span className="hidden sm:inline">Добавить мероприятие</span>
        </Link>
      </div>

      {created && (
        <p className="rounded-md bg-green-50 p-3 text-sm text-green-800">
          Сохранено. Создано записей: {created}.
        </p>
      )}
      {updated && (
        <p className="rounded-md bg-green-50 p-3 text-sm text-green-800">Изменения сохранены.</p>
      )}
      {deleted && (
        <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          Удалено записей: {deleted}.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Период" className="flex gap-4">
          {SCOPES.map((item) => (
            <Link
              key={item.value}
              href={tabHref({ scope: item.value })}
              aria-current={scope === item.value ? "page" : undefined}
              className="border-b-[3px] border-transparent py-2 text-sm font-semibold text-muted hover:text-foreground aria-[current=page]:border-accent aria-[current=page]:text-accent"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <AdminSearch scope={scope} status={status} query={filters.q ?? ""} statuses={STATUSES} />
      </div>

      {items.length === 0 ? (
        <p className="rounded-lg border border-border-subtle bg-surface p-8 text-center text-muted">
          Мероприятий не найдено.
        </p>
      ) : (
        <div className="space-y-3">
          {months.map((group) => (
            <EventMonth key={group.key} group={group}>
              <div className="space-y-1.5">
                {group.events.map((event) => (
                  <AdminEventRow key={event.id} event={event} />
                ))}
              </div>
            </EventMonth>
          ))}
        </div>
      )}

      <Pagination pathname="/admin" params={params} page={filters.page} pageCount={pageCount} />
    </div>
  );
}
