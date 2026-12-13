import { RadioIcon, VideoIcon } from "@/components/icons";
import type { EventDetail as EventDetailData } from "@/lib/events-query";
import { organStyle } from "@/lib/organ-style";
import { formatDayHeading, formatTimeRange, relativeFromNow } from "@/lib/time";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-t border-border-subtle py-3 sm:grid-cols-[220px_1fr] sm:gap-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="min-w-0 wrap-anywhere text-sm">{children}</dd>
    </div>
  );
}

/**
 * Содержимое подробной карточки. Живёт отдельным компонентом, потому что
 * рисуется в двух местах: на странице /events/[id] и в модальном окне,
 * которое перехватывает переход из списка. Оба — серверные, данные
 * тянутся одинаково.
 *
 * `heading` управляет уровнем заголовка: на странице повестка — это h1,
 * а в модалке над списком h1 уже занят шапкой сайта.
 */
export function EventDetail({
  event,
  heading = "h1",
}: {
  event: EventDetailData;
  heading?: "h1" | "h2";
}) {
  const accent = organStyle(event.organCode);
  const relative = relativeFromNow(event.startsAt);
  const Heading = heading;
  const isCancelled = event.status === "cancelled";

  return (
    <>
      {/* Отмена — первое, что должен увидеть пришедший по старой ссылке,
          поэтому она стоит выше всего остального, включая повестку. */}
      {isCancelled && (
        <p
          role="status"
          className="mb-3 rounded-[5px] bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-800"
        >
          Мероприятие отменено
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 pr-8">
        <span
          className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-medium"
          style={{ backgroundColor: accent.tint, color: accent.text }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: accent.stripe }}
          />
          {event.organName}
        </span>
        {/* Те же иконки и цвета, что в списке. Подпись здесь полная:
            в карточке она пряталась в подсказку из-за нехватки места. */}
        {event.mediaCoverage && (
          <span className="inline-flex items-center gap-1 rounded bg-purple-50 px-2 py-0.5 text-xs text-purple-700">
            <VideoIcon className="h-3.5 w-3.5" /> СМИ, видео- и фотосъёмка
          </span>
        )}
        {event.techSupport && (
          <span className="inline-flex items-center gap-1 rounded bg-teal-50 px-2 py-0.5 text-xs text-teal-700">
            <RadioIcon className="h-3.5 w-3.5" /> Звуковая и видеотрансляция
          </span>
        )}
      </div>

      <p className="mt-3 text-sm text-muted">
        <span className="first-letter:uppercase">
          {formatDayHeading(event.startsAt)}
        </span>
        , {formatTimeRange(event.startsAt, event.endsAt)}
        {/* У отменённого «через 4 дн.» звучит как обещание, что оно состоится. */}
        {relative && !isCancelled && (
          <span className="ml-2 font-medium text-teal-700">{relative}</span>
        )}
      </p>

      <Heading className="mt-1 wrap-anywhere whitespace-pre-line text-xl font-semibold leading-snug">
        {event.agenda}
      </Heading>

      <dl className="mt-5">
        <Row label="Проводит">
          {event.chair}
          {event.chairPosition && (
            <span className="block text-muted">{event.chairPosition}</span>
          )}
        </Row>
        <Row label="Место проведения">{event.venue ?? "—"}</Row>
        <Row label="Ответственный за проведение">{event.responsible ?? "—"}</Row>
        <Row label="Организации и участники">
          {event.attendees.length > 0 ? (
            <ul className="space-y-0.5">
              {event.attendees.map((attendee, index) => (
                <li key={`${attendee}-${index}`}>{attendee}</li>
              ))}
            </ul>
          ) : (
            "—"
          )}
        </Row>
        {event.notes && <Row label="Примечание">{event.notes}</Row>}
      </dl>
    </>
  );
}
