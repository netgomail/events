import Link from "next/link";
import {
  duplicateEventAction,
  setEventStatusAction,
} from "@/app/admin/(protected)/events/actions";
import type { EventListItem } from "@/lib/events-query";
import { organStyle } from "@/lib/organ-style";
import { formatLegacyDate, formatTimeRange } from "@/lib/time";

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
        className="rounded border border-border-subtle px-2 py-1 text-xs text-muted hover:border-accent hover:text-accent"
      >
        {children}
      </button>
    </form>
  );
}

export function AdminEventRow({ event }: { event: EventListItem }) {
  const accent = organStyle(event.organCode);

  return (
    <li
      className="rounded-lg border border-border-subtle bg-surface p-3"
      style={{ borderLeft: `4px solid ${accent.stripe}` }}
    >
      <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
        <div className="w-32 shrink-0 text-sm tabular-nums">
          <div className="font-medium">{formatLegacyDate(event.startsAt)}</div>
          <div className="text-xs text-muted">
            {formatTimeRange(event.startsAt, event.endsAt)}
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <Link
            href={`/admin/events/${event.id}/edit`}
            className="block whitespace-pre-line text-sm font-medium hover:text-accent hover:underline"
          >
            {event.agenda.split("\n")[0]}
          </Link>
          <p className="mt-0.5 text-xs text-muted">
            {event.chair}
            {event.venue && ` · ${event.venue}`}
            {event.responsible && ` · отв. ${event.responsible}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`rounded px-2 py-0.5 text-[11px] font-medium ${STATUS_CLASS[event.status]}`}
          >
            {STATUS_LABEL[event.status]}
          </span>
          {event.recurrenceGroupId && (
            <span
              className="rounded border border-border-subtle px-2 py-0.5 text-[11px] text-muted"
              title="Входит в серию повторов"
            >
              серия
            </span>
          )}

          <Link
            href={`/admin/events/${event.id}/edit`}
            className="rounded border border-border-subtle px-2 py-1 text-xs text-muted hover:border-accent hover:text-accent"
          >
            Править
          </Link>

          <ActionButton action={duplicateEventAction} eventId={event.id}>
            Дублировать
          </ActionButton>

          {event.status === "published" ? (
            <ActionButton
              action={setEventStatusAction}
              eventId={event.id}
              status="cancelled"
            >
              Отменить
            </ActionButton>
          ) : (
            <ActionButton
              action={setEventStatusAction}
              eventId={event.id}
              status="published"
            >
              Опубликовать
            </ActionButton>
          )}
        </div>
      </div>
    </li>
  );
}
