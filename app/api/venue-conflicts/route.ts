import { NextResponse, type NextRequest } from "next/server";
import { and, eq, gte, lt, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { events, organs, people } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { fromLocalParts, formatTimeRange } from "@/lib/time";

/**
 * Проверка занятости зала для формы мероприятия. Предупреждает, но не
 * запрещает: в старых данных встречается совещание, идущее одновременно
 * в двух залах, и такие случаи должен решать человек, а не валидатор.
 */
export async function GET(request: NextRequest) {
  if (!(await getCurrentUser())) {
    return NextResponse.json({ error: "Требуется вход" }, { status: 401 });
  }

  const params = request.nextUrl.searchParams;
  const venueId = Number(params.get("venueId"));
  const date = params.get("date") ?? "";
  const startTime = params.get("startTime") ?? "";
  const endTime = params.get("endTime") || null;
  const excludeId = Number(params.get("excludeId")) || null;

  if (
    !Number.isInteger(venueId) ||
    venueId <= 0 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !/^\d{2}:\d{2}$/.test(startTime)
  ) {
    return NextResponse.json({ conflicts: [] });
  }

  const startsAt = fromLocalParts(date, startTime);
  // Без времени окончания считаем, что совещание занимает зал на час.
  const endsAt = endTime
    ? fromLocalParts(date, endTime)
    : new Date(startsAt.getTime() + 60 * 60 * 1000);

  const conditions = [
    eq(events.venueId, venueId),
    ne(events.status, "cancelled"),
    // Пересечение интервалов: начало каждого раньше конца другого.
    lt(events.startsAt, endsAt),
    // В сыром фрагменте параметр не проходит через тип колонки, поэтому
    // дату передаём строкой — Date драйвер здесь сериализовать не умеет.
    sql`coalesce(${events.endsAt}, ${events.startsAt} + interval '1 hour') > ${startsAt.toISOString()}::timestamptz`,
    // Ограничиваем сутками, чтобы запрос шёл по индексу (venue_id, starts_at).
    gte(events.startsAt, fromLocalParts(date, "00:00")),
  ];

  if (excludeId) conditions.push(ne(events.id, excludeId));

  const rows = await db
    .select({
      id: events.id,
      startsAt: events.startsAt,
      endsAt: events.endsAt,
      agenda: events.agenda,
      chairShortName: people.shortName,
      chairText: events.chairText,
      organName: organs.name,
    })
    .from(events)
    .innerJoin(organs, eq(organs.id, events.organId))
    .leftJoin(people, eq(people.id, events.chairPersonId))
    .where(and(...conditions))
    .limit(10);

  return NextResponse.json({
    conflicts: rows.map((row) => ({
      id: row.id,
      time: formatTimeRange(row.startsAt, row.endsAt),
      agenda: row.agenda.split("\n")[0].slice(0, 120),
      chair: row.chairShortName ?? row.chairText ?? row.organName,
    })),
  });
}
