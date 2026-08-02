"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Conflict = { id: number; time: string; agenda: string; chair: string };

/**
 * Зал 505 занят в 272 записях плана — накладки случаются регулярно.
 * Показываем их сразу при вводе, но сохранять не мешаем.
 */
export function VenueConflictNotice({
  venueId,
  date,
  startTime,
  endTime,
  excludeId,
}: {
  venueId: number;
  date?: string;
  startTime?: string;
  endTime?: string;
  excludeId?: number;
}) {
  const [conflicts, setConflicts] = useState<Conflict[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    // Небольшая задержка: поля даты и времени меняются посимвольно.
    const timer = setTimeout(() => {
      if (!venueId || !date || !startTime) {
        setConflicts([]);
        return;
      }

      const params = new URLSearchParams({
        venueId: String(venueId),
        date,
        startTime,
      });
      if (endTime) params.set("endTime", endTime);
      if (excludeId) params.set("excludeId", String(excludeId));

      fetch(`/api/venue-conflicts?${params}`, { signal: controller.signal })
        .then((response) => (response.ok ? response.json() : { conflicts: [] }))
        .then((data) => setConflicts(data.conflicts ?? []))
        .catch(() => undefined);
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [venueId, date, startTime, endTime, excludeId]);

  if (conflicts.length === 0) return null;

  return (
    <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm">
      <p className="font-medium text-amber-900">
        В это время зал уже занят:
      </p>
      <ul className="mt-1 space-y-1 text-amber-900">
        {conflicts.map((conflict) => (
          <li key={conflict.id}>
            <Link
              href={`/admin/events/${conflict.id}/edit`}
              className="underline hover:no-underline"
            >
              {conflict.time} — {conflict.agenda}
            </Link>
            <span className="text-amber-800"> ({conflict.chair})</span>
          </li>
        ))}
      </ul>
      <p className="mt-1 text-xs text-amber-800">
        Это предупреждение, сохранению оно не мешает.
      </p>
    </div>
  );
}
