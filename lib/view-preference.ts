export const VIEW_COOKIE = "planner_view";

export type ViewMode = "cards" | "table";

/**
 * Выбор вида хранится в cookie, а не в localStorage: страница рендерится
 * на сервере, и cookie позволяет отдать сразу нужный вид без мигания.
 */
export function normalizeView(value: string | undefined | null): ViewMode | null {
  return value === "cards" || value === "table" ? value : null;
}

/** Год жизни — чтобы выбор пережил закрытие браузера на общем терминале. */
export function persistViewPreference(value: ViewMode): void {
  document.cookie = `${VIEW_COOKIE}=${value}; path=/; max-age=31536000; samesite=lax`;
}
