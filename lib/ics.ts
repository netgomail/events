import type { EventListItem } from "@/lib/events-query";

/** Экранирование по RFC 5545: обратный слэш, точка с запятой, запятая, перевод строки. */
function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/** Даты отдаём в UTC — так их одинаково понимают Outlook, Яндекс и Google. */
function toUtcStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/**
 * Строки длиннее 75 октетов складываются: продолжение начинается с пробела.
 * Кириллица в UTF-8 занимает два байта, поэтому считаем именно октеты.
 */
function fold(line: string): string {
  const bytes = Buffer.from(line, "utf8");
  if (bytes.length <= 75) return line;

  const parts: string[] = [];
  let start = 0;
  let limit = 75;

  while (start < bytes.length) {
    let end = Math.min(start + limit, bytes.length);
    // Не разрываем многобайтовый символ.
    while (end < bytes.length && (bytes[end] & 0xc0) === 0x80) end -= 1;
    parts.push(bytes.subarray(start, end).toString("utf8"));
    start = end;
    limit = 74;
  }

  return parts.join("\r\n ");
}

const HOUR_MS = 60 * 60 * 1000;

function eventBlock(event: EventListItem, origin: string, now: Date): string[] {
  const summary = event.agenda.split("\n")[0].slice(0, 200);
  const endsAt = event.endsAt ?? new Date(event.startsAt.getTime() + HOUR_MS);

  const description = [
    `Проводит: ${event.chair}`,
    event.chairPosition,
    event.responsible && `Ответственный: ${event.responsible}`,
    event.mediaCoverage && "СМИ, видео- и фотосъёмка",
    event.techSupport && "Звуковая и видеотрансляция",
    `Подробнее: ${origin}/events/${event.id}`,
  ]
    .filter(Boolean)
    .join("\n");

  return [
    "BEGIN:VEVENT",
    // UID должен пережить переиздание календаря, иначе подписчики увидят дубли.
    `UID:event-${event.id}@action-planner.gubkinskiy`,
    `DTSTAMP:${toUtcStamp(now)}`,
    `DTSTART:${toUtcStamp(event.startsAt)}`,
    `DTEND:${toUtcStamp(endsAt)}`,
    `SUMMARY:${escapeText(summary)}`,
    `DESCRIPTION:${escapeText(description)}`,
    event.venue ? `LOCATION:${escapeText(event.venue)}` : null,
    `CATEGORIES:${escapeText(event.organName)}`,
    `URL:${origin}/events/${event.id}`,
    event.status === "cancelled" ? "STATUS:CANCELLED" : "STATUS:CONFIRMED",
    "END:VEVENT",
  ].filter((line): line is string => line !== null);
}

export function buildCalendar(
  events: EventListItem[],
  options: { origin: string; name: string },
): string {
  const now = new Date();

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Администрация города Губкинского//План мероприятий//RU",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(options.name)}`,
    "X-WR-TIMEZONE:Asia/Yekaterinburg",
    // Подсказка клиентам, как часто перечитывать подписку.
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
    ...events.flatMap((event) => eventBlock(event, options.origin, now)),
    "END:VCALENDAR",
  ];

  return lines.map(fold).join("\r\n") + "\r\n";
}
