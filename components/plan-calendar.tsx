"use client";

import { useState } from "react";
import { ChevronIcon } from "@/components/icons";
import { monthGrid, shiftMonth } from "@/lib/calendar";

const monthName = new Intl.DateTimeFormat("ru-RU", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

type Props = {
  today: string;
  initialMonth: string;
  from?: string;
  to?: string;
  days: string[];
  select: (date: string) => void;
};

export function PlanCalendar({ today, initialMonth, from, to, days, select }: Props) {
  const [month, setMonth] = useState(initialMonth);
  const marked = new Set(days);
  const title = monthName.format(new Date(month + "-01T00:00:00Z")).replace(/\s*г\.$/, "");

  return (
    <section aria-label="Календарь мероприятий" className="panel p-4">
      <div className="mb-3 flex items-center justify-between pl-1">
        <h2 aria-live="polite" className="font-semibold first-letter:uppercase">
          {title}
        </h2>
        <div className="flex gap-1">
          {[-1, 1].map((by) => (
            <button
              key={by}
              type="button"
              onClick={() => setMonth(shiftMonth(month, by))}
              aria-label={by < 0 ? "Предыдущий месяц" : "Следующий месяц"}
              className="grid size-8 place-items-center rounded-lg text-muted hover:bg-background hover:text-accent"
            >
              <ChevronIcon className={by < 0 ? "size-4 rotate-90" : "size-4 -rotate-90"} />
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center text-sm tabular-nums">
        {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((label) => (
          <span key={label} className="pb-1 text-xs text-muted">
            {label}
          </span>
        ))}
        {monthGrid(month).map((day) => {
          const selected = Boolean(from && to && day >= from && day <= to);
          return (
            <button
              key={day}
              type="button"
              aria-label={day + (marked.has(day) ? ", есть мероприятия" : "")}
              aria-current={day === today ? "date" : undefined}
              aria-pressed={selected}
              onClick={() => select(day)}
              className={`relative mx-auto h-9 w-full max-w-9 rounded-lg transition-colors ${
                selected
                  ? "bg-accent font-semibold text-white"
                  : day === today
                    ? "bg-blue-50 font-semibold text-accent ring-1 ring-accent"
                    : day.startsWith(month)
                      ? "hover:bg-background"
                      : "text-slate-400 hover:bg-background"
              }`}
            >
              {Number(day.slice(-2))}
              {marked.has(day) && (
                <span
                  className={`absolute bottom-0.5 left-1/2 size-1.5 -translate-x-1/2 rounded-full ${selected ? "bg-white" : "bg-accent"}`}
                />
              )}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-border-subtle px-1 pt-3 text-xs text-muted">
        <span className="flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-accent" />
          Есть мероприятия
        </span>
        <button
          type="button"
          className="text-sm font-medium text-accent hover:underline"
          onClick={() => {
            setMonth(today.slice(0, 7));
            select(today);
          }}
        >
          Сегодня
        </button>
      </div>
    </section>
  );
}
