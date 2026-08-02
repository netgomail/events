import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { EventDetail } from "@/components/event-detail";
import { SiteHeader } from "@/components/site-header";
import { getEvent } from "@/lib/events-query";
import { organStyle } from "@/lib/organ-style";
import { startOfTodayLocal } from "@/lib/time";

export const dynamic = "force-dynamic";

/**
 * generateMetadata и сам компонент вызываются на один запрос по очереди,
 * и каждый тянул мероприятие вместе со списком присутствующих — четыре
 * запроса к базе вместо двух. cache() схлопывает их в один вызов.
 */
const loadEvent = cache(getEvent);

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const event = await loadEvent(Number(id));
  if (!event || event.status === "draft") {
    return { title: "Мероприятие не найдено" };
  }
  const title = event.agenda.split("\n")[0].slice(0, 70);
  return { title: event.status === "cancelled" ? `Отменено: ${title}` : title };
}

/**
 * Полная страница мероприятия: открывается по прямой ссылке, при обновлении
 * и на печати. Переход из списка перехватывается модальным окном —
 * app/@modal/(.)events/[id]/page.tsx.
 */
export default async function EventPage({ params }: Props) {
  const { id } = await params;
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId <= 0) notFound();

  // Отменённое мероприятие остаётся доступным по ссылке: её уже разослали,
  // и «страница не найдена» вместо «отменено» — худший из возможных ответов.
  // Черновик — другое дело, его наружу показывать нечего.
  const event = await loadEvent(eventId);
  if (!event || event.status === "draft") notFound();

  const accent = organStyle(event.organCode);
  const isPast = event.startsAt < startOfTodayLocal();

  return (
    <>
      <SiteHeader />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-4 sm:px-6 sm:py-6">
        <Link
          href={isPast ? "/archive" : "/"}
          className="no-print mb-3 inline-block text-sm text-muted hover:text-accent"
        >
          ← К списку мероприятий
        </Link>

        <article
          className="rounded-[5px] border border-border-subtle bg-surface p-4 sm:p-6"
          style={{ borderTop: `4px solid ${accent.stripe}` }}
        >
          <EventDetail event={event} />
        </article>
      </main>

      <footer className="border-t border-border-subtle py-4 text-center text-xs text-muted">
        Администрация города Губкинского, {new Date().getFullYear()}
      </footer>
    </>
  );
}
