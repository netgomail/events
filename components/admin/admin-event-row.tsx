import Link from "next/link";
import { duplicateEventAction, setEventStatusAction } from "@/app/admin/(protected)/events/actions";
import type { EventListItem } from "@/lib/events-query";
import { EventCard } from "@/components/event-card";

const STATUS_LABEL: Record<EventListItem["status"], string> = {
  draft: "Черновик",
  published: "Опубликовано",
  cancelled: "Отменено",
};

const STATUS_CLASS: Record<EventListItem["status"], string> = {
  draft: "bg-amber-100 text-amber-900",
  published: "bg-green-100 text-green-900",
  cancelled: "bg-red-100 text-red-900",
};

function ActionButton({
  action,
  eventId,
  status,
  children,
}: {
  action: (formData: FormData) => Promise<void>;
  eventId: number;
  status?: string;
  children: React.ReactNode;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={eventId} />
      {status && <input type="hidden" name="status" value={status} />}
      <button
        type="submit"
        className="rounded-md px-2 py-1.5 text-xs font-medium text-muted hover:bg-background hover:text-accent"
      >
        {children}
      </button>
    </form>
  );
}

export function AdminEventRow({ event }: { event: EventListItem }) {
  const href = `/admin/events/${event.id}/edit`;
  const published = event.status === "published";
  return (
    <EventCard
      event={event}
      href={href}
      actions={
        <div className="mx-2.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-border-subtle py-2 lg:mx-0 lg:mr-3 lg:shrink-0 lg:flex-col lg:items-end lg:border-t-0 lg:border-l lg:py-0 lg:pl-3">
          <div className="flex items-center gap-2">
            {event.recurrenceGroupId && <span className="text-xs text-muted">Серия</span>}
            <span
              className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${STATUS_CLASS[event.status]}`}
            >
              {STATUS_LABEL[event.status]}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <Link
              href={href}
              className="rounded-md px-2 py-1.5 text-xs font-medium text-accent hover:bg-blue-50"
            >
              Изменить
            </Link>
            <ActionButton action={duplicateEventAction} eventId={event.id}>
              Дублировать
            </ActionButton>
            <ActionButton
              action={setEventStatusAction}
              eventId={event.id}
              status={published ? "cancelled" : "published"}
            >
              {published ? "Отменить" : "Опубликовать"}
            </ActionButton>
          </div>
        </div>
      }
    />
  );
}
