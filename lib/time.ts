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

/** Верхняя строка плитки даты: «АВГ». */
export function formatMonthShort(date: Date): string {
  return format(local(date), "MMM", { locale: ru }).replace(".", "").toUpperCase();
}

/** Число месяца крупно в плитке даты: «3». */
export function formatDayNumber(date: Date): string {
  return format(local(date), "d");
}

/** Ключ группировки по месяцу: «2026-08». */
export function monthKey(date: Date): string {
  return format(local(date), "yyyy-MM");
}

/** Заголовок группы месяца: «Август 2026» — именительный падеж, не «августа». */
export function formatMonthHeading(date: Date): string {
  const name = format(local(date), "LLLL yyyy", { locale: ru });
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** Начало суток по местному времени для произвольной даты. */
function startOfDayLocal(date: Date): Date {
  const d = local(date);
  return new Date(
    new TZDate(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, APP_TZ).getTime(),
  );
}

/**
 * Подсказка «когда»: «сегодня», «завтра», «через 5 дн.».
 * За пределами недели возвращает пустую строку — там уже нужна точная дата,
 * а она и так стоит в плитке слева.
 */
export function relativeFromNow(date: Date): string {
  const days = Math.round(
    (startOfDayLocal(date).getTime() - startOfTodayLocal().getTime()) / 86_400_000,
  );
  if (days === 0) return "сегодня";
  if (days === 1) return "завтра";
  if (days === -1) return "вчера";
  if (days > 1 && days <= 7) return `через ${days} дн.`;
  if (days < -1 && days >= -7) return `${Math.abs(days)} дн. назад`;
  return "";
}

/** Склонение счётчика в заголовке месяца: 1 мероприятие / 2 мероприятия / 5 мероприятий. */
export function pluralEvents(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 14) return "мероприятий";
  if (mod10 === 1) return "мероприятие";
  if (mod10 >= 2 && mod10 <= 4) return "мероприятия";
  return "мероприятий";
}

/** Короткая дата для таблицы и админки: «03.08.2026». */
export function formatLegacyDate(date: Date): string {
  return format(local(date), "dd.MM.yyyy");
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
