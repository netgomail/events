import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { ru } from "date-fns/locale";

/** Губкинский — Ямало-Ненецкий АО, UTC+5. */
export const APP_TZ = "Asia/Yekaterinburg";

/** Смотрит на момент времени «глазами» местного часового пояса. */
function local(date: Date): TZDate {
  return new TZDate(date.getTime(), APP_TZ);
}

/**
 * Собирает момент времени из локальной даты и времени администрации.
 * `date` — «2026-08-03», `time` — «14:15».
 */
export function fromLocalParts(date: string, time: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  const tzDate = new TZDate(year, month - 1, day, hours, minutes, 0, APP_TZ);
  return new Date(tzDate.getTime());
}

/** Ключ группировки по дню: «2026-08-03». */
export function dayKey(date: Date): string {
  return format(local(date), "yyyy-MM-dd");
}

/** Заголовок дня: «3 августа 2026, понедельник». */
export function formatDayHeading(date: Date): string {
  return format(local(date), "d MMMM yyyy, EEEE", { locale: ru });
}

/** Короткая дата для таблицы: «03-08-2026» — как в старом плане. */
export function formatLegacyDate(date: Date): string {
  return format(local(date), "dd-MM-yyyy");
}

/** «14:15» */
export function formatTime(date: Date): string {
  return format(local(date), "HH:mm");
}

/** Для value у <input type="date"> / <input type="time">. */
export function toDateInputValue(date: Date): string {
  return format(local(date), "yyyy-MM-dd");
}

export function toTimeInputValue(date: Date): string {
  return format(local(date), "HH:mm");
}

/**
 * Интервал в формулировке старого плана: «в 14:15» либо «с 10:00 по 12:00».
 */
export function formatTimeRange(startsAt: Date, endsAt: Date | null): string {
  return endsAt
    ? `с ${formatTime(startsAt)} по ${formatTime(endsAt)}`
    : `в ${formatTime(startsAt)}`;
}

/** Начало текущего дня по местному времени — граница «актуальные / прошедшие». */
export function startOfTodayLocal(): Date {
  const now = local(new Date());
  const tzDate = new TZDate(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    APP_TZ,
  );
  return new Date(tzDate.getTime());
}

/** «Обновлено: 18:44:18» в подвале публичной страницы. */
export function formatUpdatedAt(date: Date): string {
  return format(local(date), "HH:mm:ss");
}
