import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { getEvent } from "@/lib/events-query";
import { organStyle } from "@/lib/organ-style";
import { formatDayHeading, formatTimeRange, startOfTodayLocal } from "@/lib/time";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const event = await getEvent(Number(id));
  if (!event) return { title: "Мероприятие не найдено" };
  return { title: event.agenda.split("\n")[0].slice(0, 70) };
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-t border-border-subtle py-3 sm:grid-cols-[220px_1fr] sm:gap-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

export default async function EventPage({ params }: Props) {
  const { id } = await params;
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId <= 0) notFound();

  const event = await getEvent(eventId);
  if (!event || event.status !== "published") notFound();

  const accent = organStyle(event.organCode);
  const isPast = event.startsAt < startOfTodayLocal();

  return (
    <>
      <SiteHeader active={isPast ? "archive" : "current"} />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-4 sm:px-6 sm:py-6">
        <Link
          href={isPast ? "/archive" : "/"}
          className="no-print mb-3 inline-block text-sm text-muted hover:text-accent"
        >
          ← К списку мероприятий
        </Link>

        <article
          className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-6"
          style={{ borderTop: `4px solid ${accent.stripe}` }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center rounded px-2 py-0.5 text-xs font-medium"
              style={{ backgroundColor: accent.tint, color: accent.text }}
            >
              {event.organName}
            </span>
            {event.mediaCoverage && (
              <span className="rounded border border-border-subtle px-2 py-0.5 text-xs text-muted">
                СМИ, видео- и фотосъёмка
              </span>
            )}
            {event.techSupport && (
              <span className="rounded border border-border-subtle px-2 py-0.5 text-xs text-muted">
                Звуковая и видеотрансляция
              </span>
            )}
          </div>

          <p className="mt-3 text-sm text-muted first-letter:uppercase">
            {formatDayHeading(event.startsAt)},{" "}
            {formatTimeRange(event.startsAt, event.endsAt)}
          </p>

          <h1 className="mt-1 whitespace-pre-line text-xl font-semibold leading-snug">
            {event.agenda}
          </h1>

          <dl className="mt-5">
            <Row label="Проводит">
              {event.chair}
              {event.chairPosition && (
                <span className="block text-muted">{event.chairPosition}</span>
              )}
            </Row>
            <Row label="Место проведения">{event.venue ?? "—"}</Row>
            <Row label="Ответственный за проведение">
              {event.responsible ?? "—"}
            </Row>
            <Row label="Список присутствующих">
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

          <div className="no-print mt-5 flex flex-wrap gap-2 border-t border-border-subtle pt-4">
            <a
              href={`/api/events/${event.id}/calendar.ics`}
              className="rounded-md border border-border-subtle px-3 py-1.5 text-sm hover:border-accent hover:text-accent"
            >
              Добавить в календарь
            </a>
          </div>
        </article>
      </main>

      <footer className="border-t border-border-subtle py-4 text-center text-xs text-muted">
        Администрация города Губкинского, {new Date().getFullYear()}
      </footer>
    </>
  );
}
