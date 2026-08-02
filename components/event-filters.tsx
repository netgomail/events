"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { SearchIcon } from "@/components/icons";
import type { Organ, Venue } from "@/db/schema";

type Props = {
  organs: Organ[];
  venues: Venue[];
};

/** Пауза после последнего нажатия клавиши: за это время дописывают слово. */
const SEARCH_DELAY_MS = 300;

export function EventFilters({ organs, venues }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const selectedOrgans = (searchParams.get("organ") ?? "")
    .split(",")
    .filter(Boolean);
  const query = searchParams.get("q") ?? "";

  function apply(
    changes: Record<string, string | undefined>,
    mode: "push" | "replace" = "push",
  ) {
    const params = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    // Любая смена фильтра возвращает на первую страницу.
    params.delete("page");
    const url = `${pathname}?${params}`;
    if (mode === "replace") router.replace(url, { scroll: false });
    else router.push(url, { scroll: false });
  }

  // --- живой поиск -------------------------------------------------------
  // Поле управляемое, а запрос уходит с паузой после набора. appliedRef хранит
  // последнее отправленное значение: без него эффект синхронизации с адресной
  // строкой затирал бы то, что человек печатает прямо сейчас.
  const [draft, setDraft] = useState(query);
  const appliedRef = useRef(query);

  useEffect(() => {
    if (query !== appliedRef.current) {
      appliedRef.current = query;
      setDraft(query);
    }
  }, [query]);

  useEffect(() => {
    const trimmed = draft.trim();
    if (trimmed === appliedRef.current) return;
    const timer = setTimeout(() => {
      appliedRef.current = trimmed;
      // replace, а не push: иначе каждая буква оседает в истории браузера
      // и «назад» пришлось бы жать столько раз, сколько символов набрано.
      startTransition(() => apply({ q: trimmed || undefined }, "replace"));
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);
  // -----------------------------------------------------------------------

  function toggleOrgan(code: string) {
    const next = selectedOrgans.includes(code)
      ? selectedOrgans.filter((c) => c !== code)
      : [...selectedOrgans, code];
    apply({ organ: next.join(",") || undefined });
  }

  const hasFilters =
    selectedOrgans.length > 0 ||
    Boolean(query) ||
    Boolean(searchParams.get("venue")) ||
    Boolean(searchParams.get("from")) ||
    Boolean(searchParams.get("to"));

  const inputClass =
    "rounded-[5px] border border-border-subtle bg-surface px-3 py-1.5 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent";

  return (
    <div className="no-print rounded-[5px] border border-border-subtle bg-surface">
      <div className="flex flex-wrap items-center gap-2 p-3 sm:p-4">
        <div className="relative min-w-0 flex-1 sm:min-w-[280px]">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Поиск по повестке, руководителю, залу"
            aria-label="Поиск"
            className={`${inputClass} w-full pl-9`}
          />
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              appliedRef.current = "";
              setDraft("");
              router.push(pathname, { scroll: false });
            }}
            className="rounded-[5px] border border-border-subtle px-3 py-1.5 text-sm text-muted hover:text-foreground"
          >
            Сбросить
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border-subtle px-3 pb-3 pt-3 text-sm sm:px-4 sm:pb-4">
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
      </div>

      {/* Легенда старого плана: цвет заливки строки означал, кто проводит.
          Метки не просто поясняют цвет — по ним же список и фильтруется. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border-subtle px-3 py-3 text-xs sm:px-4">
        <span className="text-muted">Цветовая маркировка:</span>
        {organs.map((organ) => {
          const active = selectedOrgans.includes(organ.code);
          return (
            <button
              key={organ.code}
              type="button"
              onClick={() => toggleOrgan(organ.code)}
              aria-pressed={active}
              title={active ? "Убрать из фильтра" : "Показать только этот орган"}
              className={`inline-flex items-center gap-1.5 rounded-[5px] px-1.5 py-1 transition-colors ${
                active
                  ? "bg-accent/10 font-medium text-accent"
                  : "text-foreground hover:bg-background"
              }`}
            >
              <span
                aria-hidden
                className="h-3.5 w-3.5 rounded-[3px] border border-border-subtle"
                style={{ backgroundColor: organ.colorHex }}
              />
              {organ.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
