"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { persistViewPreference, type ViewMode } from "@/lib/view-preference";

const OPTIONS: { value: ViewMode; label: string }[] = [
  { value: "cards", label: "Карточки" },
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
      className="inline-flex rounded-md border border-border-subtle bg-surface p-0.5"
      role="group"
      aria-label="Вид списка"
    >
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => select(option.value)}
          aria-pressed={current === option.value}
          className={`rounded px-3 py-1 text-sm font-medium transition-colors ${
            current === option.value
              ? "bg-accent text-white"
              : "text-muted hover:text-foreground"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
