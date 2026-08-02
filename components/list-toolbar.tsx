"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { EventFilters } from "@/components/event-filters";
import { ChevronIcon, FilterIcon } from "@/components/icons";
import type { Organ, Venue } from "@/db/schema";

type Props = {
  active: "current" | "archive";
  organs: Organ[];
  venues: Venue[];
  total: number;
};

/** Параметры, которые считаются фильтром (вид списка и страница — не в счёт). */
const FILTER_KEYS = ["q", "organ", "venue", "from", "to"] as const;

export function ListToolbar({ active, organs, venues, total }: Props) {
  const searchParams = useSearchParams();

  const activeCount = FILTER_KEYS.filter((key) => {
    const value = searchParams.get(key);
    return value !== null && value !== "";
  }).length;

  // Если человек пришёл по ссылке с фильтрами, панель открыта сразу: иначе
  // список выглядел бы урезанным без единого намёка почему.
  const [open, setOpen] = useState(activeCount > 0);

  // Контейнер белый, поэтому активная вкладка не может быть белой — она
  // берёт цвет фона страницы, чуть притемнённый, и читается как «нажатая».
  const tabClass = (isActive: boolean) =>
    isActive
      ? "bg-[#dfe3f4] text-foreground"
      : "text-muted hover:bg-background hover:text-foreground";

  return (
    <div className="no-print space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center gap-1 rounded-[5px] bg-surface p-1">
          <Link
            href="/"
            aria-current={active === "current" ? "page" : undefined}
            className={`rounded-[5px] px-3 py-1 text-sm font-medium transition-colors ${tabClass(active === "current")}`}
          >
            Актуальные
          </Link>
          <Link
            href="/archive"
            aria-current={active === "archive" ? "page" : undefined}
            className={`rounded-[5px] px-3 py-1 text-sm font-medium transition-colors ${tabClass(active === "archive")}`}
          >
            Прошедшие
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className={`inline-flex items-center gap-1.5 rounded-[5px] border px-3 py-1.5 text-sm font-medium transition-colors ${
            open || activeCount > 0
              ? "border-accent bg-surface text-accent"
              : "border-border-subtle bg-surface text-muted hover:text-foreground"
          }`}
        >
          <FilterIcon />
          Фильтр
          {/* Счётчик нужен именно в свёрнутом виде: иначе непонятно,
              почему список короче, чем ожидалось. */}
          {activeCount > 0 && (
            <span className="rounded-full bg-accent px-1.5 text-[11px] font-semibold text-white tabular-nums">
              {activeCount}
            </span>
          )}
          <ChevronIcon
            className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>

        {/* Счётчик найденного остаётся на виду и со свёрнутой панелью. */}
        <span className="ml-auto text-sm text-muted">
          Найдено: <b className="text-foreground tabular-nums">{total}</b>
        </span>
      </div>

      {open && <EventFilters organs={organs} venues={venues} />}
    </div>
  );
}
