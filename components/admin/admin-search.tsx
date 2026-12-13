"use client";

import Link from "next/link";
import { SearchIcon } from "@/components/icons";

type Props = {
  scope: string;
  status: string;
  query: string;
  statuses: readonly { value: string; label: string }[];
};

export function AdminSearch({ scope, status, query, statuses }: Props) {
  return (
    <form key={status + "/" + query} className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
      <input type="hidden" name="scope" value={scope} />
      <select
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        name="status"
        aria-label="Статус"
        className="field sm:w-47"
        defaultValue={status}
      >
        {statuses.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
      <div className="relative min-w-0 flex-1 sm:w-62">
        <SearchIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
        <input
          type="search"
          name="q"
          aria-label="Поиск мероприятий"
          defaultValue={query ?? ""}
          placeholder="Поиск мероприятий"
          className="field pl-9"
        />
      </div>
      <button type="submit" className="control min-h-11">
        Найти
      </button>
      {(query || status !== "all") && (
        <Link className="text-sm text-accent hover:underline" href={`/admin?scope=${scope}`}>
          Сбросить
        </Link>
      )}
    </form>
  );
}
