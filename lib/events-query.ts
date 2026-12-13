import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  gte,
  inArray,
  isNotNull,
  lt,
  or,
  sql,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { eventAttendees, events, organs, people, venues } from "@/db/schema";
import type { Filters } from "@/lib/filters";
import { APP_TZ, monthKey, fromLocalParts, startOfTodayLocal } from "@/lib/time";

export type EventListItem = {
  id: number;
  startsAt: Date;
  endsAt: Date | null;
  agenda: string;
  chair: string;
  chairPosition: string | null;
  venue: string | null;
  responsible: string | null;
  mediaCoverage: boolean;
  techSupport: boolean;
  organCode: string;
  organName: string;
  organColor: string;
  status: "draft" | "published" | "cancelled";
  recurrenceGroupId: string | null;
  /** Заполняется отдельно через attachAttendees: listEvents их не выбирает. */
  attendees?: string[];
};

export type EventDetail = EventListItem & {
  notes: string | null;
  attendees: string[];
};

export type MonthGroup = { key: string; date: Date; events: EventListItem[] };

/** people джойнится дважды: как проводящий и как ответственный. */
const chairPerson = alias(people, "chair_person");
const responsiblePerson = alias(people, "responsible_person");

export type Scope = "upcoming" | "past" | "all";

/**
 * Публичные страницы видят только опубликованное; админка — всё,
 * поэтому статус задаётся вызывающей стороной, а не зашит в условие.
 */
function buildConditions(
  filters: Filters,
  scope: Scope,
  status?: "draft" | "published" | "cancelled",
) {
  const boundary = startOfTodayLocal();
  const conditions = [];

  if (status) conditions.push(eq(events.status, status));
  if (scope === "upcoming") conditions.push(gte(events.startsAt, boundary));
  if (scope === "past") conditions.push(lt(events.startsAt, boundary));

  if (filters.organs.length > 0) {
    conditions.push(inArray(organs.code, filters.organs));
  }
  if (filters.venue) {
    conditions.push(eq(events.venueId, filters.venue));
  }
  if (filters.group) {
    conditions.push(
      exists(
        db
          .select({ id: eventAttendees.id })
          .from(eventAttendees)
          .where(
            and(eq(eventAttendees.eventId, events.id), eq(eventAttendees.textValue, filters.group)),
          ),
      ),
    );
  }
  if (filters.from) {
    conditions.push(gte(events.startsAt, fromLocalParts(filters.from, "00:00")));
  }
  if (filters.to) {
    conditions.push(lt(events.startsAt, fromLocalParts(filters.to, "24:00")));
  }
  if (filters.q) {
    const like = `%${filters.q}%`;
    // Полнотекстовый поиск по повестке (GIN-индекс) плюс подстрока по ФИО,
    // чтобы «Бандурко» находилось и как проводящий, и внутри повестки.
    conditions.push(
      or(
        sql`to_tsvector('russian', ${events.agenda}) @@ websearch_to_tsquery('russian', ${filters.q})`,
        sql`${events.agenda} ILIKE ${like}`,
        sql`${chairPerson.shortName} ILIKE ${like}`,
        sql`${events.chairText} ILIKE ${like}`,
        sql`${venues.name} ILIKE ${like}`,
        sql`${events.venueText} ILIKE ${like}`,
        exists(
          db
            .select({ id: eventAttendees.id })
            .from(eventAttendees)
            .leftJoin(people, eq(people.id, eventAttendees.personId))
            .where(
              and(
                eq(eventAttendees.eventId, events.id),
                sql`coalesce(${people.shortName}, ${eventAttendees.textValue}) ILIKE ${like}`,
              ),
            ),
        ),
      )!,
    );
  }

  return and(...conditions);
}

function baseSelect() {
  return db
    .select({
      id: events.id,
      startsAt: events.startsAt,
      endsAt: events.endsAt,
      agenda: events.agenda,
      chairShortName: chairPerson.shortName,
      chairPosition: chairPerson.position,
      chairText: events.chairText,
      venueName: venues.name,
      venueText: events.venueText,
      responsibleShortName: responsiblePerson.shortName,
      responsibleText: events.responsibleText,
      mediaCoverage: events.mediaCoverage,
      techSupport: events.techSupport,
      status: events.status,
      notes: events.notes,
      recurrenceGroupId: events.recurrenceGroupId,
      organCode: organs.code,
      organName: organs.name,
      organColor: organs.colorHex,
    })
    .from(events)
    .innerJoin(organs, eq(organs.id, events.organId))
    .leftJoin(chairPerson, eq(chairPerson.id, events.chairPersonId))
    .leftJoin(venues, eq(venues.id, events.venueId))
    .leftJoin(responsiblePerson, eq(responsiblePerson.id, events.responsiblePersonId));
}

type RawRow = Awaited<ReturnType<ReturnType<typeof baseSelect>["execute"]>>[number];

function toListItem(row: RawRow): EventListItem {
  return {
    id: row.id,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    agenda: row.agenda,
    chair: row.chairShortName ?? row.chairText ?? "—",
    chairPosition: row.chairPosition,
    venue: row.venueName ?? row.venueText,
    responsible: row.responsibleShortName ?? row.responsibleText,
    mediaCoverage: row.mediaCoverage,
    techSupport: row.techSupport,
    organCode: row.organCode,
    organName: row.organName,
    organColor: row.organColor,
    status: row.status,
    recurrenceGroupId: row.recurrenceGroupId,
  };
}

export async function listEvents(
  filters: Filters,
  scope: Scope,
  options: {
    pageSize?: number;
    ascending?: boolean;
    /** «all» нужен только админке — публичные страницы видят опубликованное. */
    status?: "draft" | "published" | "cancelled" | "all";
  } = {},
): Promise<{ items: EventListItem[]; total: number; pageCount: number }> {
  const { pageSize = 50, status = "published" } = options;
  const where = buildConditions(filters, scope, status === "all" ? undefined : status);
  const offset = (filters.page - 1) * pageSize;

  const [rows, totals] = await Promise.all([
    baseSelect()
      .where(where)
      .orderBy(
        scope === "upcoming" || options.ascending ? asc(events.startsAt) : desc(events.startsAt),
        asc(events.id),
      )
      .limit(pageSize)
      .offset(offset),
    db.select({ value: count() }).from(baseSelect().where(where).as("matches")),
  ]);

  const total = totals[0]?.value ?? 0;
  return {
    items: rows.map(toListItem),
    total,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export function groupByMonth(items: EventListItem[]): MonthGroup[] {
  const groups = new Map<string, MonthGroup>();
  for (const item of items) {
    const key = monthKey(item.startsAt);
    const group = groups.get(key);
    if (group) {
      group.events.push(item);
    } else {
      groups.set(key, { key, date: item.startsAt, events: [item] });
    }
  }
  return [...groups.values()];
}

/**
 * Присутствующие для уже выбранной страницы — одним запросом на всю страницу.
 * В listEvents их не тянем: там пришлось бы либо джойнить и размножать строки
 * мероприятий, ломая пагинацию, либо делать запрос на каждую строку.
 */
export async function attachAttendees<T extends { id: number }>(
  items: T[],
): Promise<(T & { attendees: string[] })[]> {
  if (items.length === 0) return [];

  const rows = await db
    .select({
      eventId: eventAttendees.eventId,
      textValue: eventAttendees.textValue,
      shortName: people.shortName,
    })
    .from(eventAttendees)
    .leftJoin(people, eq(people.id, eventAttendees.personId))
    .where(
      inArray(
        eventAttendees.eventId,
        items.map((item) => item.id),
      ),
    )
    .orderBy(asc(eventAttendees.sortOrder));

  const byEvent = new Map<number, string[]>();
  for (const row of rows) {
    const name = row.shortName ?? row.textValue;
    if (!name) continue;
    const list = byEvent.get(row.eventId);
    if (list) list.push(name);
    else byEvent.set(row.eventId, [name]);
  }

  return items.map((item) => ({ ...item, attendees: byEvent.get(item.id) ?? [] }));
}

export async function getEvent(id: number): Promise<EventDetail | null> {
  const [row] = await baseSelect().where(eq(events.id, id)).limit(1);
  if (!row) return null;

  const attendeeRows = await db
    .select({
      textValue: eventAttendees.textValue,
      shortName: people.shortName,
    })
    .from(eventAttendees)
    .leftJoin(people, eq(people.id, eventAttendees.personId))
    .where(eq(eventAttendees.eventId, id))
    .orderBy(asc(eventAttendees.sortOrder));

  return {
    ...toListItem(row),
    notes: row.notes,
    attendees: attendeeRows
      .map((a) => a.shortName ?? a.textValue)
      .filter((v): v is string => Boolean(v)),
  };
}

export async function listOrgans() {
  return db.select().from(organs).orderBy(asc(organs.sortOrder));
}

export async function listActiveVenues() {
  return db
    .select()
    .from(venues)
    .where(eq(venues.isActive, true))
    .orderBy(asc(venues.sortOrder), asc(venues.name));
}

// Календарь учитывает поиск и участников по обе стороны от сегодняшней даты.
// Даты самого фильтра намеренно убираем, чтобы можно было выбрать соседний день.
export async function listEventDays(filters: Filters) {
  const where = buildConditions({ ...filters, from: undefined, to: undefined }, "all", "published");
  const matches = baseSelect().where(where).as("matches");
  const day = sql<string>`to_char(${matches.startsAt} at time zone ${APP_TZ}, 'YYYY-MM-DD')`;
  const rows = await db.selectDistinct({ day }).from(matches);
  return rows.map((row) => row.day);
}

export async function listParticipantGroups() {
  const rows = await db
    .selectDistinct({ name: eventAttendees.textValue })
    .from(eventAttendees)
    .innerJoin(events, eq(events.id, eventAttendees.eventId))
    .where(and(eq(events.status, "published"), isNotNull(eventAttendees.textValue)))
    .orderBy(eventAttendees.textValue);
  return rows.flatMap(({ name }) => (name && name.length <= 300 ? [name] : []));
}
