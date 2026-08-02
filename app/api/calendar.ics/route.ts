import { type NextRequest } from "next/server";
import { listEvents, listOrgans } from "@/lib/events-query";
import { parseFilters } from "@/lib/filters";
import { buildCalendar } from "@/lib/ics";

export const dynamic = "force-dynamic";

/**
 * Подписка на план мероприятий для Outlook / Яндекс Календаря.
 * Принимает те же фильтры, что и публичная страница, поэтому можно
 * подписаться, например, только на совещания у Главы города:
 *   /api/calendar.ics?organ=head
 */
export async function GET(request: NextRequest) {
  const params = Object.fromEntries(request.nextUrl.searchParams.entries());
  const filters = parseFilters(params);

  // Подписка тянет и ближайшее прошлое, и будущее: календарные клиенты
  // показывают историю, а «прошедшие» по 476 записей туда не нужны.
  const [{ items }, organs] = await Promise.all([
    listEvents(filters, "upcoming", { pageSize: 500 }),
    listOrgans(),
  ]);

  const origin = request.nextUrl.origin;
  // В названии календаря показываем название органа, а не его код из URL.
  const selected = organs
    .filter((organ) => filters.organs.includes(organ.code))
    .map((organ) => organ.name);
  const name = selected.length
    ? `План мероприятий: ${selected.join(", ")}`
    : "План мероприятий Администрации города Губкинского";

  return new Response(buildCalendar(items, { origin, name }), {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "cache-control": "public, max-age=300",
      "content-disposition": 'inline; filename="action-planner.ics"',
    },
  });
}
