"use client";

import {
  deleteEventAction,
  deleteSeriesAction,
} from "@/app/admin/(protected)/events/actions";

/**
 * Удаление подтверждается в браузере: восстановить запись из журнала
 * можно только вручную, поэтому случайный клик недопустим.
 */
export function DeleteEventButtons({
  eventId,
  recurrenceGroupId,
}: {
  eventId: number;
  recurrenceGroupId: string | null;
}) {
  return (
    <div className="flex flex-wrap gap-2 rounded-lg border border-red-200 bg-red-50/50 p-4">
      <form
        action={deleteEventAction}
        onSubmit={(event) => {
          if (!confirm("Удалить это мероприятие?")) event.preventDefault();
        }}
      >
        <input type="hidden" name="id" value={eventId} />
        <button
          type="submit"
          className="rounded-md border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-100"
        >
          Удалить мероприятие
        </button>
      </form>

      {recurrenceGroupId && (
        <form
          action={deleteSeriesAction}
          onSubmit={(event) => {
            if (!confirm("Удалить всю серию повторов целиком?")) {
              event.preventDefault();
            }
          }}
        >
          <input type="hidden" name="groupId" value={recurrenceGroupId} />
          <button
            type="submit"
            className="rounded-md border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-100"
          >
            Удалить всю серию
          </button>
        </form>
      )}
    </div>
  );
}
