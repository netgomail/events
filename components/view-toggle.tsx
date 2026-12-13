"use client";

import { ListIcon, TableIcon } from "@/components/icons";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { persistViewPreference, type ViewMode } from "@/lib/view-preference";

const OPTIONS: { value: ViewMode; label: string }[] = [
  { value: "cards", label: "Список" },
  { value: "table", label: "Таблица" },
];

export function ViewToggle({ current }: { current: ViewMode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function select(value: ViewMode) {
    persistViewPreference(value);
    const params = new URLSearchParams(searchParams);
    params.set("view", value);
    router.push(`${pathname}?${params}`, { scroll: false });
  }

  return (
    <div
      className="inline-flex rounded-lg border border-border-subtle bg-surface p-1"
      role="group"
      aria-label="Вид списка"
    >
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => select(option.value)}
          aria-label={option.label}
          title={option.label}
          aria-pressed={current === option.value}
          className={`grid h-[30px] w-9 place-items-center rounded-md transition-colors ${
            current === option.value ? "bg-blue-50 text-accent" : "text-muted hover:text-foreground"
          }`}
        >
          {option.value === "cards" ? <ListIcon /> : <TableIcon />}
        </button>
      ))}
    </div>
  );
}
