import Link from "next/link";
import {
  ClockIcon,
  MapPinIcon,
  RadioIcon,
  UserIcon,
  UsersIcon,
  VideoIcon,
} from "@/components/icons";
import type { EventListItem } from "@/lib/events-query";
import { organStyle } from "@/lib/organ-style";
import {
  formatDayNumber,
  formatMonthShort,
  formatTime,
  formatTimeRange,
  relativeFromNow,
} from "@/lib/time";

/** Сколько присутствующих показываем целиком, остальные — счётчиком. */
const VISIBLE_ATTENDEES = 2;

export function EventCard({ event }: { event: EventListItem }) {
  const accent = organStyle(event.organCode);
  const attendees = event.attendees ?? [];
  const hiddenAttendees = attendees.length - VISIBLE_ATTENDEES;
  const relative = relativeFromNow(event.startsAt);
  const isToday = relative === "сегодня";

  return (
    <article className="print-keep card-soft rounded-[5px] bg-surface transition-shadow">
      <Link
        href={`/events/${event.id}`}
        className="flex items-start gap-3 rounded-[5px] p-3 sm:gap-4 sm:p-4"
      >
        {/* Плитка даты: число — крупно, месяц и время подписями. Заливка
            сразу показывает, чей это орган, без чтения бейджа. */}
        <div
          className="flex w-16 shrink-0 flex-col items-center justify-center rounded-[5px] px-2 py-2.5 text-center sm:w-20 sm:py-3"
          style={{ backgroundColor: accent.tint, color: accent.text }}
        >
          <span className="text-[10px] font-semibold uppercase tracking-wide opacity-80">
            {formatMonthShort(event.startsAt)}
          </span>
          <span className="mt-0.5 text-xl font-bold leading-none tabular-nums sm:text-2xl">
            {formatDayNumber(event.startsAt)}
          </span>
          <span className="mt-1 text-[11px] font-medium tabular-nums opacity-80">
            {formatTime(event.startsAt)}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium"
                style={{ backgroundColor: accent.tint, color: accent.text }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: accent.stripe }}
                />
                {event.organName}
              </span>
              {event.mediaCoverage && (
                <span
                  title="Средства массовой информации, видео- и фотосъёмка"
                  className="inline-flex items-center gap-1 rounded bg-purple-50 px-1.5 py-0.5 text-[10px] text-purple-700"
                >
                  <VideoIcon /> СМИ
                </span>
              )}
              {event.techSupport && (
                <span
                  title="Звуковая и видеотрансляция"
                  className="inline-flex items-center gap-1 rounded bg-teal-50 px-1.5 py-0.5 text-[10px] text-teal-700"
                >
                  <RadioIcon /> Трансляция
                </span>
              )}
            </div>
            {relative && (
              <span
                className={`shrink-0 whitespace-nowrap text-[11px] font-medium ${
                  isToday ? "text-accent" : "text-teal-700"
                }`}
              >
                {relative}
              </span>
            )}
          </div>

          {/* Заголовок — повестка: именно её ищут глазами. Бывает нумерованным
              списком, поэтому обрезаем до двух строк, полный текст открывается
              на странице мероприятия. */}
          <div className="line-clamp-2 text-sm font-semibold leading-snug text-foreground">
            {event.agenda}
          </div>

          {/* Кто проводит — подписью под заголовком, как автор под названием:
              фамилия тёмная и заметная, должность приглушена. Отдельной иконки
              не даём, чтобы не путать с ответственным в строке ниже. */}
          <div
            className="mt-1 line-clamp-1 text-[13px] text-muted"
            title="Проводит мероприятие"
          >
            <span className="font-medium text-foreground">{event.chair}</span>
            {event.chairPosition && <> — {event.chairPosition}</>}
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
            <span className="inline-flex items-center gap-1" title="Время проведения">
              <ClockIcon />
              {formatTimeRange(event.startsAt, event.endsAt)}
            </span>
            {/* Пределы шире, чем в исходном макете: там карточка стояла
                в узкой колонке, здесь — во всю ширину, и «малый конференц-зал
                (505) 5 этаж» обрезался при свободном месте. */}
            {event.venue && (
              <span className="inline-flex min-w-0 items-center gap-1" title="Место проведения">
                <MapPinIcon />
                <span className="max-w-[340px] truncate">{event.venue}</span>
              </span>
            )}
            {event.responsible && (
              <span className="inline-flex min-w-0 items-center gap-1" title="Ответственный за проведение">
                <UserIcon />
                <span className="max-w-[240px] truncate">{event.responsible}</span>
              </span>
            )}
            {/* Показываем только первых двоих: у части мероприятий в списке
                до 25 человек, и целиком он растянул бы карточку на пол-экрана,
                а сетка держится на том, что карточки одной высоты. */}
            {attendees.length > 0 && (
              <span
                className="inline-flex min-w-0 items-center gap-1"
                title={`Присутствующие: ${attendees.join("; ")}`}
              >
                <UsersIcon />
                <span className="max-w-[280px] truncate">
                  {attendees.slice(0, VISIBLE_ATTENDEES).join(", ")}
                </span>
                {hiddenAttendees > 0 && (
                  <span className="shrink-0">и ещё {hiddenAttendees}</span>
                )}
              </span>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}
