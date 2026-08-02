/**
 * Разовый импорт годового плана из выгрузок старой системы (legacy/*.html).
 *
 * Файлы сохранены в windows-1251 и свёрстаны таблицей: одна <tr> — одно
 * мероприятие, заливка строки кодирует тип органа. Скрипт идемпотентен:
 * ключ legacy_hash не даёт создать дубли при повторном запуске.
 *
 *   npm run db:import-legacy
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import * as cheerio from "cheerio";
import iconv from "iconv-lite";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { eventAttendees, events, organs, people, venues } from "../db/schema";
import {
  collapseWhitespace,
  isBlankLegacyValue,
  normalizeKey,
  splitPositionAndName,
} from "../lib/normalize";
import { fromLocalParts } from "../lib/time";

const LEGACY_DIR = path.join(process.cwd(), "legacy");

const SOURCES = [
  { file: "Годовой план - прошедшие.html", label: "прошедшие" },
  { file: "Годовой план - актуальные.html", label: "актуальные" },
];

/** Заливка строки в старой таблице → код органа. */
const COLOR_TO_ORGAN: Record<string, string> = {
  "#ead6ff": "okrug",
  "#ffff99": "duma",
  "#99ccff": "head",
  "#fefefe": "other",
};

type LegacyRow = {
  color: string;
  chair: string;
  agenda: string;
  dateTime: string;
  venue: string;
  responsible: string;
  attendees: string;
  media: string;
  tech: string;
};

/* ------------------------------------------------------------------ */
/* Разбор HTML                                                         */
/* ------------------------------------------------------------------ */

function readLegacyHtml(file: string): string {
  const buffer = readFileSync(path.join(LEGACY_DIR, file));
  return iconv.decode(buffer, "win1251");
}

function parseRows(html: string): { rows: LegacyRow[]; skipped: string[] } {
  const $ = cheerio.load(html);
  const rows: LegacyRow[] = [];
  const skipped: string[] = [];

  $("tr[bgcolor]").each((_, tr) => {
    const color = ($(tr).attr("bgcolor") ?? "").toLowerCase();
    // #cccccc — строка заголовка таблицы, у неё нет данных.
    if (!COLOR_TO_ORGAN[color]) return;

    const cells = $(tr)
      .find("td")
      .map((_, td) => {
        // <br> внутри ячейки разделяет дату/время и элементы списка.
        const withBreaks = ($(td).html() ?? "").replace(/<br\s*\/?>/gi, "\n");
        return cheerio.load(`<div>${withBreaks}</div>`)("div").text().trim();
      })
      .get();

    if (cells.length < 9) {
      skipped.push(
        `строка «${cells[0] ?? "?"}»: ${cells.length} ячеек вместо 9 (выгрузка обрезана)`,
      );
      return;
    }

    rows.push({
      color,
      chair: cells[1],
      agenda: cells[2],
      dateTime: cells[3],
      venue: cells[4],
      responsible: cells[5],
      attendees: cells[6],
      media: cells[7],
      tech: cells[8],
    });
  });

  return { rows, skipped };
}

/**
 * «03-08-2026\nв 14:15» → начало без окончания.
 * «13-08-2026\nc 10:00 по 12:00» → начало и окончание.
 * Учтите: в выгрузке «c» латинская — регулярка допускает оба варианта.
 */
function parseDateTime(
  raw: string,
): { startsAt: Date; endsAt: Date | null } | null {
  const value = collapseWhitespace(raw);

  const dateMatch = value.match(/(\d{2})-(\d{2})-(\d{4})/);
  if (!dateMatch) return null;
  const [, day, month, year] = dateMatch;
  const date = `${year}-${month}-${day}`;

  const rangeMatch = value.match(/[cс]\s*(\d{1,2}):(\d{2})\s*по\s*(\d{1,2}):(\d{2})/i);
  if (rangeMatch) {
    const [, sh, sm, eh, em] = rangeMatch;
    return {
      startsAt: fromLocalParts(date, `${sh.padStart(2, "0")}:${sm}`),
      endsAt: fromLocalParts(date, `${eh.padStart(2, "0")}:${em}`),
    };
  }

  const singleMatch = value.match(/(\d{1,2}):(\d{2})/);
  if (!singleMatch) return null;
  const [, h, m] = singleMatch;
  return { startsAt: fromLocalParts(date, `${h.padStart(2, "0")}:${m}`), endsAt: null };
}

/**
 * Присутствующие перечислены через «;», перевод строки, иногда запятую.
 * По запятой режем только если фрагмент целиком состоит из «Фамилия И.О.» —
 * иначе развалятся строки вроде «Члены КЧС и ОПБ, приглашённые лица».
 */
const PERSON_PATTERN = /^[А-ЯЁ][а-яё-]+\s+[А-ЯЁ]\.\s?[А-ЯЁ]\.?$/u;

function splitAttendees(raw: string): string[] {
  if (isBlankLegacyValue(raw)) return [];

  return raw
    .split(/[;\n]+/)
    .flatMap((chunk) => {
      const parts = chunk.split(",").map((p) => collapseWhitespace(p));
      const allArePeople =
        parts.length > 1 && parts.every((p) => p === "" || PERSON_PATTERN.test(p));
      return allArePeople ? parts : [collapseWhitespace(chunk)];
    })
    .filter((value) => value.length > 0 && !isBlankLegacyValue(value));
}

/* ------------------------------------------------------------------ */
/* Справочники: находим или заводим                                    */
/* ------------------------------------------------------------------ */

class Registry {
  private personIds = new Map<string, number>();
  private venueIds = new Map<string, number>();
  private organIds = new Map<string, number>();

  stats = { peopleCreated: 0, venuesCreated: 0 };

  async load() {
    for (const organ of await db.select().from(organs)) {
      this.organIds.set(organ.code, organ.id);
    }
    for (const person of await db.select().from(people)) {
      this.personIds.set(person.normalizedName, person.id);
    }
    for (const venue of await db.select().from(venues)) {
      this.venueIds.set(venue.normalizedName, venue.id);
    }
  }

  organId(color: string): number {
    const code = COLOR_TO_ORGAN[color];
    const id = this.organIds.get(code);
    if (!id) throw new Error(`Орган «${code}» отсутствует — сначала запустите npm run db:seed`);
    return id;
  }

  /**
   * Возвращает id человека для строки вида «Начальник УДИК Худышева О.М.»
   * либо null, если это орган, а не человек («Дума города Губкинского»).
   */
  async personId(raw: string): Promise<number | null> {
    if (isBlankLegacyValue(raw)) return null;

    const parsed = splitPositionAndName(raw);
    if (!parsed) return null;

    const key = normalizeKey(parsed.shortName);
    const existing = this.personIds.get(key);
    if (existing) {
      // Должность в разных строках записана по-разному — сохраняем первую непустую.
      if (parsed.position) {
        await db
          .update(people)
          .set({ position: parsed.position })
          .where(eq(people.id, existing))
          .then(() => undefined);
      }
      return existing;
    }

    const [created] = await db
      .insert(people)
      .values({
        lastName: parsed.lastName,
        shortName: parsed.shortName,
        normalizedName: key,
        position: parsed.position,
      })
      .returning({ id: people.id });

    this.personIds.set(key, created.id);
    this.stats.peopleCreated += 1;
    return created.id;
  }

  async venueId(raw: string): Promise<number | null> {
    if (isBlankLegacyValue(raw)) return null;

    const name = collapseWhitespace(raw);
    const key = normalizeKey(name);
    const existing = this.venueIds.get(key);
    if (existing) return existing;

    const roomMatch = name.match(/\((\d+)\)/);
    const floorMatch = name.match(/(\d+)\s*этаж/);

    const [created] = await db
      .insert(venues)
      .values({
        name,
        normalizedName: key,
        room: roomMatch?.[1] ?? null,
        floor: floorMatch ? Number(floorMatch[1]) : null,
        sortOrder: 100,
      })
      .returning({ id: venues.id });

    this.venueIds.set(key, created.id);
    this.stats.venuesCreated += 1;
    return created.id;
  }

  lookupPerson(raw: string): number | null {
    const parsed = splitPositionAndName(raw);
    if (!parsed) return null;
    return this.personIds.get(normalizeKey(parsed.shortName)) ?? null;
  }
}

/* ------------------------------------------------------------------ */
/* Импорт                                                              */
/* ------------------------------------------------------------------ */

/**
 * Зал входит в ключ намеренно: в исходных данных есть совещание, которое
 * идёт одновременно в двух залах (строки 439 и 440) — это две разные записи,
 * а не дубль. Без зала в ключе вторая строка терялась.
 */
function legacyHash(row: LegacyRow): string {
  return createHash("sha256")
    .update(
      [row.dateTime, row.agenda, row.chair, row.venue]
        .map(collapseWhitespace)
        .join("|"),
    )
    .digest("hex");
}

async function main() {
  const registry = new Registry();
  await registry.load();

  const existingHashes = new Set(
    (await db.select({ hash: events.legacyHash }).from(events))
      .map((r) => r.hash)
      .filter((h): h is string => h !== null),
  );

  let created = 0;
  let skippedDuplicates = 0;
  const problems: string[] = [];

  for (const source of SOURCES) {
    const { rows, skipped } = parseRows(readLegacyHtml(source.file));
    problems.push(...skipped.map((s) => `[${source.label}] ${s}`));
    console.log(`${source.file}: строк с данными ${rows.length}`);

    for (const row of rows) {
      const hash = legacyHash(row);
      if (existingHashes.has(hash)) {
        skippedDuplicates += 1;
        continue;
      }

      const when = parseDateTime(row.dateTime);
      if (!when) {
        problems.push(`[${source.label}] не разобрана дата: «${row.dateTime}»`);
        continue;
      }

      const chairPersonId = await registry.personId(row.chair);
      const responsiblePersonId = await registry.personId(row.responsible);
      const venueId = await registry.venueId(row.venue);

      const [event] = await db
        .insert(events)
        .values({
          organId: registry.organId(row.color),
          chairPersonId,
          chairText: chairPersonId ? null : collapseWhitespace(row.chair) || null,
          agenda: row.agenda.trim(),
          startsAt: when.startsAt,
          endsAt: when.endsAt,
          venueId,
          venueText: venueId ? null : collapseWhitespace(row.venue) || null,
          responsiblePersonId,
          responsibleText:
            responsiblePersonId || isBlankLegacyValue(row.responsible)
              ? null
              : collapseWhitespace(row.responsible),
          mediaCoverage: /^да$/i.test(row.media.trim()),
          techSupport: /^да$/i.test(row.tech.trim()),
          status: "published",
          legacyHash: hash,
        })
        .returning({ id: events.id });

      const attendeeValues = splitAttendees(row.attendees).map((value, index) => {
        const personId = registry.lookupPerson(value);
        return {
          eventId: event.id,
          personId,
          textValue: personId ? null : value,
          sortOrder: index,
        };
      });

      if (attendeeValues.length > 0) {
        await db.insert(eventAttendees).values(attendeeValues);
      }

      existingHashes.add(hash);
      created += 1;
    }
  }

  console.log("\n--- Итог импорта ---");
  console.log(`Создано мероприятий:      ${created}`);
  console.log(`Пропущено как дубли:      ${skippedDuplicates}`);
  console.log(`Заведено людей:           ${registry.stats.peopleCreated}`);
  console.log(`Заведено залов:           ${registry.stats.venuesCreated}`);
  console.log(`Всего мероприятий в БД:   ${await db.$count(events)}`);

  if (problems.length > 0) {
    console.log(`\nНе импортировано (${problems.length}):`);
    for (const problem of problems) console.log(`  • ${problem}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
