/**
 * Пастельные цвета старой легенды (#ead6ff, #ffff99, #99ccff, #fefefe)
 * годятся как заливка, но на них не читается текст и они неразличимы
 * при печати в ч/б. Поэтому для полосы и бейджа берём насыщенный вариант
 * того же оттенка, а исходный цвет остаётся образцом в легенде.
 */
const ACCENTS: Record<string, { stripe: string; tint: string; text: string }> = {
  okrug: { stripe: "#7c3aed", tint: "#f5f0ff", text: "#5b21b6" },
  duma: { stripe: "#c2820b", tint: "#fffbeb", text: "#854d0e" },
  head: { stripe: "#1d4ed8", tint: "#eff6ff", text: "#1e40af" },
  other: { stripe: "#64748b", tint: "#f8fafc", text: "#334155" },
};

const FALLBACK = ACCENTS.other;

export function organStyle(code: string) {
  return ACCENTS[code] ?? FALLBACK;
}
