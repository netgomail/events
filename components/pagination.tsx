import Link from "next/link";
import type { RawSearchParams } from "@/lib/filters";

function hrefFor(
  pathname: string,
  params: RawSearchParams,
  page: number,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    const single = Array.isArray(value) ? value[0] : value;
    if (single && key !== "page") search.set(key, single);
  }
  if (page > 1) search.set("page", String(page));
  const query = search.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function Pagination({
  pathname,
  params,
  page,
  pageCount,
}: {
  pathname: string;
  params: RawSearchParams;
  page: number;
  pageCount: number;
}) {
  if (pageCount <= 1) return null;

  const linkClass =
    "rounded-md border border-border-subtle bg-surface px-3 py-1.5 text-sm hover:border-accent hover:text-accent";
  const disabledClass =
    "rounded-md border border-border-subtle px-3 py-1.5 text-sm text-muted opacity-50";

  return (
    <nav
      className="no-print flex items-center justify-center gap-3 pt-2"
      aria-label="Постраничная навигация"
    >
      {page > 1 ? (
        <Link href={hrefFor(pathname, params, page - 1)} className={linkClass}>
          ← Назад
        </Link>
      ) : (
        <span className={disabledClass}>← Назад</span>
      )}

      <span className="text-sm text-muted tabular-nums">
        Страница {page} из {pageCount}
      </span>

      {page < pageCount ? (
        <Link href={hrefFor(pathname, params, page + 1)} className={linkClass}>
          Вперёд →
        </Link>
      ) : (
        <span className={disabledClass}>Вперёд →</span>
      )}
    </nav>
  );
}
