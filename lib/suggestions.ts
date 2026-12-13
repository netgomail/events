import { normalizeKey } from "./normalize";

export type Suggestion = { name: string; position?: string | null };

/** Сначала совпадения с начала фамилии, затем в имени и в должности. */
export function suggestionsFor(options: Suggestion[], query: string): Suggestion[] {
  const term = normalizeKey(query);
  if (!term) return [];
  const prefix: Suggestion[] = [];
  const names: Suggestion[] = [];
  const positions: Suggestion[] = [];
  for (const option of options) {
    const key = normalizeKey(option.name);
    if (key.startsWith(term)) prefix.push(option);
    else if (key.includes(term)) names.push(option);
    else if (option.position && normalizeKey(option.position).includes(term))
      positions.push(option);
    if (prefix.length === 8) break;
  }
  return [...prefix, ...names, ...positions].slice(0, 8);
}
