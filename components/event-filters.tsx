"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Organ, Venue } from "@/db/schema";
import { organStyle } from "@/lib/organ-style";

type Props = {
  organs: Organ[];
  venues: Venue[];
  total: number;
};

export function EventFilters({ organs, venues, total }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const selectedOrgans = (searchParams.get("organ") ?? "")
    .split(",")
    .filter(Boolean);
  const query = searchParams.get("q") ?? "";

  function apply(changes: Record<string, string | undefined>) {
    const params = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    // Любая смена фильтра возвращает на первую страницу.
    params.delete("page");
    router.push(`${pathname}?${params}`, { scroll: false });
  }

  function toggleOrgan(code: string) {
    const next = selectedOrgans.includes(code)
      ? selectedOrgans.filter((c) => c !== code)
      : [...selectedOrgans, code];
    apply({ organ: next.join(",") || undefined });
  }

  const hasFilters =
    selectedOrgans.length > 0 ||
    Boolean(searchParams.get("q")) ||
    Boolean(searchParams.get("venue")) ||
    Boolean(searchParams.get("from")) ||
    Boolean(searchParams.get("to"));

  const inputClass =
    "rounded-md border border-border-subtle bg-surface px-3 py-1.5 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent";

  return (
    <div className="no-print space-y-3 rounded-lg border border-border-subtle bg-surface p-3 sm:p-4">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const value = new FormData(event.currentTarget).get("q");
          apply({ q: String(value ?? "").trim() || undefined });
        }}
        className="flex flex-wrap items-center gap-2"
      >
        {/* Поле неуправляемое: key сбрасывает его при навигации «назад» и по «Сбросить». */}
        <input
          key={query}
          type="search"
          name="q"
          defaultValue={query}
          placeholder="Поиск по повестке, руководителю, залу"
          aria-label="Поиск"
          className={`${inputClass} min-w-0 flex-1 sm:min-w-[280px]`}
        />
        <button
          type="submit"
          className="rounded-md bg-accent px-4 py-1.5 text-sm font-medium text-white hover:opacity-90"
        >
          Найти
        </button>
        {hasFilters && (
          <button
            type="button"
            onClick={() => router.push(pathname, { scroll: false })}
            className="rounded-md border border-border-subtle px-3 py-1.5 text-sm text-muted hover:text-foreground"
          >
            Сбросить
          </button>
        )}
      </form>

      {/* Легенда из старого плана, но каждая метка теперь фильтрует список. */}
      <div className="flex flex-wrap items-center gap-1.5">
        {organs.map((organ) => {
          const accent = organStyle(organ.code);
          const active = selectedOrgans.includes(organ.code);
          return (
            <button
              key={organ.code}
              type="button"
              onClick={() => toggleOrgan(organ.code)}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                active
                  ? "border-transparent text-white"
                  : "border-border-subtle text-muted hover:text-foreground"
              }`}
              style={active ? { backgroundColor: accent.stripe } : undefined}
            >
              <span
                aria-hidden
                className="h-2.5 w-2.5 rounded-full border border-black/15"
                style={{ backgroundColor: active ? "#fff" : organ.colorHex }}
              />
              {organ.name}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <select
          value={searchParams.get("venue") ?? ""}
          onChange={(event) => apply({ venue: event.target.value || undefined })}
          aria-label="Место проведения"
          className={inputClass}
        >
          <option value="">Все залы</option>
          {venues.map((venue) => (
            <option key={venue.id} value={venue.id}>
              {venue.name}
            </option>
          ))}
        </select>

        <label className="flex items-center gap-1.5 text-muted">
          с
          <input
            type="date"
            value={searchParams.get("from") ?? ""}
            onChange={(event) => apply({ from: event.target.value || undefined })}
            className={inputClass}
          />
        </label>
        <label className="flex items-center gap-1.5 text-muted">
          по
          <input
            type="date"
            value={searchParams.get("to") ?? ""}
            onChange={(event) => apply({ to: event.target.value || undefined })}
            className={inputClass}
          />
        </label>

        <span className="ml-auto text-muted">
          Найдено: <b className="text-foreground tabular-nums">{total}</b>
        </span>
      </div>
    </div>
  );
}
