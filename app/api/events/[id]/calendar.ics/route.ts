import { type NextRequest } from "next/server";
import { getEvent } from "@/lib/events-query";
import { buildCalendar } from "@/lib/ics";

export const dynamic = "force-dynamic";

/** Одно мероприятие файлом — кнопка «Добавить в календарь» на карточке. */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return new Response("Мероприятие не найдено", { status: 404 });
  }

  const event = await getEvent(eventId);
  if (!event || event.status !== "published") {
    return new Response("Мероприятие не найдено", { status: 404 });
  }

  const body = buildCalendar([event], {
    origin: request.nextUrl.origin,
    name: event.agenda.split("\n")[0].slice(0, 80),
  });

  return new Response(body, {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `attachment; filename="event-${eventId}.ics"`,
    },
  });
}
