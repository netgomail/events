/**
 * Пастельные цвета старой легенды (#ead6ff, #ffff99, #99ccff, #fefefe)
 * годятся как заливка, но на них не читается текст и они неразличимы
 * при печати в ч/б. Поэтому для полосы и бейджа берём насыщенный вариант
 * того же оттенка, а исходный цвет остаётся образцом в легенде.
 *
 * `tint` заливает бейдж и плитку даты в карточке — там фон белый, поэтому
 * пастель взята чуть плотнее исходной, иначе оттенок пропадает.
 *
 * `row` — заливка строки таблицы. Совпадает с `tint`, кроме «иных органов»:
 * это самая частая категория, и подкрашивать её значит красить полтаблицы
 * без пользы для различения, поэтому такие строки остаются белыми.
 */
const ACCENTS: Record<
  string,
  { stripe: string; tint: string; row: string; text: string }
> = {
  okrug: { stripe: "#7c3aed", tint: "#efeafc", row: "#efeafc", text: "#5b21b6" },
  duma: { stripe: "#c2820b", tint: "#fcf3dd", row: "#fcf3dd", text: "#854d0e" },
  head: { stripe: "#1d4ed8", tint: "#e6eefc", row: "#e6eefc", text: "#1e40af" },
  other: { stripe: "#64748b", tint: "#eaeef4", row: "#ffffff", text: "#334155" },
};

const FALLBACK = ACCENTS.other;

export function organStyle(code: string) {
  return ACCENTS[code] ?? FALLBACK;
}
