import type { Metadata } from "next";
import { asc, count, eq } from "drizzle-orm";
import { db } from "@/db";
import { events, venues } from "@/db/schema";
import { Directory } from "@/components/admin/directory";

export const metadata: Metadata = { title: "Залы" };

export default async function VenuesPage() {
  const rows = await db
    .select({
      id: venues.id,
      name: venues.name,
      room: venues.room,
      floor: venues.floor,
      capacity: venues.capacity,
      isActive: venues.isActive,
      usage: count(events.id),
    })
    .from(venues)
    .leftJoin(events, eq(venues.id, events.venueId))
    .groupBy(venues.id)
    .orderBy(asc(venues.sortOrder), asc(venues.name));

  return (
    <Directory
      entity="venue"
      rows={rows.map(({ id, isActive, usage, ...values }) => ({
        id,
        isActive,
        usage,
        values,
        name: values.name,
        description: [
          values.room && `Помещение ${values.room}`,
          values.floor !== null && `Этаж ${values.floor}`,
          values.capacity && `До ${values.capacity} чел.`,
        ]
          .filter(Boolean)
          .join(" · "),
      }))}
    />
  );
}
