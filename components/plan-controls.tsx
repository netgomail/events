"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition, type ReactNode } from "react";
import { CalendarIcon, FilterIcon, SearchIcon } from "@/components/icons";
import { PlanCalendar } from "@/components/plan-calendar";
import { PrintButton } from "@/components/print-button";
import { ViewToggle } from "@/components/view-toggle";
import { organStyle } from "@/lib/organ-style";
import type { Filters } from "@/lib/filters";
import type { ViewMode } from "@/lib/view-preference";
import type { Organ, Venue } from "@/db/schema";

type Props = {
  filters: Filters;
  organs: Organ[];
  venues: Venue[];
  groups: string[];
  days: string[];
  today: string;
  month: string;
  view: ViewMode;
  children: ReactNode;
};

export function PlanControls({
  filters,
  organs,
  venues,
  groups,
  days,
  today,
  month,
  view,
  children,
}: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [rangeOpen, setRangeOpen] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { from, to, group, venue } = filters;
  const [selected, setSelected] = useOptimistic(filters.organs);
  const day = from && from === to ? from : undefined;
  const range = Boolean((from || to) && !day);
  const otherFilters = Boolean(selected.length || group || venue || from || to);
  const query = filters.q ?? "";

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (search.current && !timer.current) search.current.value = query;
  }, [query]);

  function apply(changes: Record<string, string | undefined>, route = pathname, replace = false) {
    clearTimeout(timer.current);
    timer.current = undefined;
    const params = new URLSearchParams(searchParams);
    params.delete("page");
    const values = { q: search.current?.value.trim(), ...changes };
    for (const [key, value] of Object.entries(values)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    if (changes.organ === undefined && selected !== filters.organs) {
      if (selected.length) params.set("organ", selected.join(","));
      else params.delete("organ");
    }
    const url = params.size ? `${route}?${params}` : route;
    startTransition(() => {
      if (changes.organ !== undefined) setSelected(changes.organ.split(",").filter(Boolean));
      if (replace) router.replace(url, { scroll: false });
      else router.push(url, { scroll: false });
    });
  }

  function chooseDate(date: string) {
    const next = date === day ? undefined : date;
    setMobileOpen(false);
    setRangeOpen(false);
    apply({ from: next, to: next }, date < today ? "/archive" : "/");
  }

  function reset() {
    if (search.current) search.current.value = "";
    setRangeOpen(false);
    apply({ group: "", organ: "", venue: "", from: "", to: "" });
  }

  return (
    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_316px] lg:gap-7 print:block">
      <aside
        className={`no-print space-y-4 lg:sticky lg:top-3 lg:max-h-[calc(100vh-1.5rem)] lg:overflow-y-auto lg:col-start-2 lg:row-start-1 lg:block ${mobileOpen ? "block" : "hidden"}`}
      >
        <PlanCalendar
          key={month}
          days={days}
          select={chooseDate}
          today={today}
          initialMonth={month}
          from={from}
          to={to}
        />
        <section className="panel space-y-4 p-5">
          <h2 className="font-semibold">Кто проводит</h2>
          {organs.map((organ) => (
            <label
              key={organ.id}
              className="flex cursor-pointer items-center gap-2.5 text-sm hover:text-accent"
            >
              <input
                type="checkbox"
                className="size-4 accent-accent"
                checked={selected.includes(organ.code)}
                onChange={(event) => {
                  const next = event.target.checked
                    ? [...selected, organ.code]
                    : selected.filter((code) => code !== organ.code);
                  apply({ organ: next.join(",") });
                }}
              />
              {organ.name}
              <span
                className="ml-auto size-2.5 rounded-full"
                style={{ backgroundColor: organStyle(organ.code).stripe }}
              />
            </label>
          ))}
          <label className="block border-t border-border-subtle pt-4 text-sm font-medium">
            Место проведения
            <select
              className="field mt-2 font-normal"
              value={venue ?? ""}
              onChange={(e) => apply({ venue: e.target.value })}
            >
              <option value="">Все залы</option>
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Организации и группы
            <select
              className="field mt-2 font-normal"
              value={group ?? ""}
              onChange={(e) => apply({ group: e.target.value })}
            >
              <option value="">Все участники</option>
              {groups.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="primary w-full lg:hidden"
          >
            Показать план
          </button>
        </section>
      </aside>

      <div className="min-w-0 lg:col-start-1 lg:row-start-1">
        <div className="no-print mb-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <nav className="flex gap-4 sm:gap-6" aria-label="Разделы плана">
              {[
                ["/", "Актуальные"],
                ["/archive", "Архив"],
              ].map(([path, name]) => (
                <button
                  key={path}
                  type="button"
                  aria-current={path === pathname ? "page" : undefined}
                  onClick={() => {
                    setRangeOpen(false);
                    apply({ from: "", to: "" }, path);
                  }}
                  className={`h-10 border-b-[3px] text-sm font-semibold sm:text-base ${pathname === path ? "border-accent text-accent" : "border-transparent text-muted hover:text-foreground"}`}
                >
                  {name}
                </button>
              ))}
            </nav>
            <div className="flex items-center gap-2">
              <PrintButton />
              <ViewToggle current={view} />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-0 flex-1">
              <SearchIcon className="absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted" />
              <input
                type="search"
                aria-label="Поиск мероприятий"
                ref={search}
                defaultValue={query}
                maxLength={200}
                placeholder="Поиск по повестке, участникам или месту"
                className="field pl-11"
                onChange={() => {
                  clearTimeout(timer.current);
                  timer.current = setTimeout(() => apply({}, pathname, true), 300);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") apply({}, pathname, true);
                }}
              />
            </div>
            <button
              type="button"
              aria-expanded={rangeOpen || range}
              className="control min-h-11"
              aria-label="Выбрать период"
              onClick={() => {
                if (range) {
                  apply({ from: "", to: "" });
                  setRangeOpen(false);
                } else setRangeOpen(!rangeOpen);
              }}
            >
              <CalendarIcon className="size-4.5" />
              <span className="hidden sm:inline">{range ? "Убрать период" : "Период"}</span>
            </button>
            <button
              type="button"
              aria-expanded={mobileOpen}
              aria-label="Календарь и фильтры"
              className="control min-h-11 lg:hidden"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              <FilterIcon />
            </button>
          </div>
          {(rangeOpen || range) && (
            <form
              key={`${from}-${to}`}
              className="panel flex flex-wrap items-end gap-3 p-3 text-sm"
              onSubmit={(event) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                const start = String(data.get("from"));
                const end = String(data.get("to"));
                apply(
                  { from: start, to: end },
                  end && end < today ? "/archive" : start && start >= today ? "/" : pathname,
                );
                setRangeOpen(false);
              }}
            >
              <label>
                С<input name="from" type="date" defaultValue={from} className="field mt-1 block" />
              </label>
              <label>
                По
                <input name="to" type="date" defaultValue={to} className="field mt-1 block" />
              </label>
              <button type="submit" className="primary min-h-11">
                Применить
              </button>
            </form>
          )}
          {(otherFilters || query) && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {day && (
                <button
                  type="button"
                  className="rounded-lg bg-blue-100 px-3 py-1.5 font-medium text-accent"
                  onClick={() => chooseDate(day)}
                >
                  {day.split("-").reverse().join(".")} ×
                </button>
              )}
              {otherFilters && <span className="text-muted lg:hidden">Применены фильтры</span>}
              <button type="button" className="text-accent hover:underline" onClick={reset}>
                Сбросить всё
              </button>
            </div>
          )}
        </div>
        <div aria-busy={pending} className="transition-opacity aria-busy:opacity-60">
          {children}
        </div>
      </div>
    </div>
  );
}
