import Link from "next/link";
import { AdminEventRow } from "@/components/admin/admin-event-row";
import { Pagination } from "@/components/pagination";
import { listEvents, type Scope } from "@/lib/events-query";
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
  const status =
    STATUSES.find((s) => s.value === single(params, "status"))?.value ?? "all";

  const { items, total, pageCount } = await listEvents(filters, scope, {
    status,
    pageSize: 40,
  });

  const created = single(params, "created");
  const updated = single(params, "updated");
  const deleted = single(params, "deleted");

  function tabHref(next: Record<string, string>) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      const value1 = Array.isArray(value) ? value[0] : value;
      if (value1 && key !== "page") search.set(key, value1);
    }
    for (const [key, value] of Object.entries(next)) search.set(key, value);
    return `/admin?${search}`;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-lg font-semibold">Мероприятия</h1>
        <Link
          href="/admin/events/new"
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          Добавить мероприятие
        </Link>
        <span className="ml-auto text-sm text-muted">
          Найдено: <b className="text-foreground tabular-nums">{total}</b>
        </span>
      </div>

      {created && (
        <p className="rounded-md bg-green-50 p-3 text-sm text-green-800">
          Сохранено. Создано записей: {created}.
        </p>
      )}
      {updated && (
        <p className="rounded-md bg-green-50 p-3 text-sm text-green-800">
          Изменения сохранены.
        </p>
      )}
      {deleted && (
        <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          Удалено записей: {deleted}.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border-subtle bg-surface p-3">
        <div className="flex flex-wrap gap-1">
          {SCOPES.map((item) => (
            <Link
              key={item.value}
              href={tabHref({ scope: item.value })}
              className={`rounded-md px-3 py-1.5 text-sm ${
                scope === item.value
                  ? "bg-accent text-white"
                  : "text-muted hover:text-foreground"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap gap-1">
          {STATUSES.map((item) => (
            <Link
              key={item.value}
              href={tabHref({ status: item.value })}
              className={`rounded-md px-2.5 py-1.5 text-xs ${
                status === item.value
                  ? "bg-foreground text-white"
                  : "text-muted hover:text-foreground"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <form className="ml-auto flex min-w-0 gap-2">
          <input type="hidden" name="scope" value={scope} />
          <input type="hidden" name="status" value={status} />
          <input
            type="search"
            name="q"
            defaultValue={filters.q ?? ""}
            placeholder="Поиск"
            className="min-w-0 rounded-md border border-border-subtle px-3 py-1.5 text-sm outline-none focus:border-accent"
          />
          <button
            type="submit"
            className="rounded-md border border-border-subtle px-3 py-1.5 text-sm hover:border-accent hover:text-accent"
          >
            Найти
          </button>
        </form>
      </div>

      {items.length === 0 ? (
        <p className="rounded-lg border border-border-subtle bg-surface p-8 text-center text-muted">
          Мероприятий не найдено.
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((event) => (
            <AdminEventRow key={event.id} event={event} />
          ))}
        </ul>
      )}

      <Pagination
        pathname="/admin"
        params={params}
        page={filters.page}
        pageCount={pageCount}
      />
    </div>
  );
}
