import { z } from "zod";

/**
 * Фильтры публичного списка. Живут в URL, чтобы ссылку на отфильтрованный
 * список можно было переслать коллеге — в старой системе такого не было.
 */
export const filtersSchema = z.object({
  q: z.string().trim().max(200).optional(),
  /** Коды органов через запятую: «head,duma». */
  organ: z.string().trim().optional(),
  venue: z.coerce.number().int().positive().optional(),
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  view: z.enum(["cards", "table"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
});

export type Filters = z.infer<typeof filtersSchema> & { organs: string[] };

export type RawSearchParams = Record<string, string | string[] | undefined>;

export function parseFilters(params: RawSearchParams): Filters {
  const flat: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    const single = Array.isArray(value) ? value[0] : value;
    if (single !== undefined && single !== "") flat[key] = single;
  }

  const parsed = filtersSchema.safeParse(flat);
  const data = parsed.success ? parsed.data : filtersSchema.parse({});

  return {
    ...data,
    organs: data.organ ? data.organ.split(",").filter(Boolean) : [],
  };
}


export function hasActiveFilters(filters: Filters): boolean {
  return Boolean(
    filters.q || filters.organs.length || filters.venue || filters.from || filters.to,
  );
}
