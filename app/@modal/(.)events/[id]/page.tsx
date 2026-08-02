import { notFound } from "next/navigation";
import { EventDetail } from "@/components/event-detail";
import { Modal } from "@/components/modal";
import { getEvent } from "@/lib/events-query";
import { startOfTodayLocal } from "@/lib/time";

export const dynamic = "force-dynamic";

/**
 * Перехват перехода из списка: карточка открывается окном поверх, а адрес
 * в строке браузера меняется на /events/[id]. По прямой ссылке, при
 * обновлении и на печати перехвата нет — рисуется app/events/[id]/page.tsx.
 */
export default async function EventModal({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId <= 0) notFound();

  const event = await getEvent(eventId);
  if (!event || event.status !== "published") notFound();

  const isPast = event.startsAt < startOfTodayLocal();

  return (
    <Modal fallbackHref={isPast ? "/archive" : "/"}>
      {/* h2, а не h1: заголовок страницы уже занят шапкой сайта под окном. */}
      <EventDetail event={event} heading="h2" />
    </Modal>
  );
}
