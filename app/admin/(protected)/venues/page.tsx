import type { Metadata } from "next";
import { asc, sql } from "drizzle-orm";
import { db } from "@/db";
import { events, venues } from "@/db/schema";
import { DirectoryForm } from "@/components/admin/directory-form";
import { saveVenueAction, toggleVenueAction } from "@/app/admin/(protected)/directories/actions";

export const dynamic = "force-dynamic";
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
      usage: sql<number>`(
        select count(*) from ${events} where ${events.venueId} = ${venues.id}
      )`,
    })
    .from(venues)
    .orderBy(asc(venues.sortOrder), asc(venues.name));

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <DirectoryForm
        action={saveVenueAction}
        title="Добавить зал"
        submitLabel="Добавить"
        fields={[
          {
            name: "name",
            label: "Название",
            placeholder: "малый конференц-зал (505) 5 этаж",
            required: true,
          },
          { name: "room", label: "Номер помещения", placeholder: "505" },
          { name: "floor", label: "Этаж", type: "number" },
          { name: "capacity", label: "Вместимость, чел.", type: "number" },
        ]}
      />

      <div className="space-y-3">
        <h1 className="text-lg font-semibold">Залы</h1>

        <ul className="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-surface">
          {rows.map((venue) => (
            <li
              key={venue.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3 text-sm"
            >
              <span className={venue.isActive ? "font-medium" : "font-medium text-muted line-through"}>
                {venue.name}
              </span>
              {venue.capacity && (
                <span className="text-xs text-muted">до {venue.capacity} чел.</span>
              )}
              <span className="ml-auto text-xs text-muted tabular-nums">
                мероприятий: {venue.usage}
              </span>
              <form action={toggleVenueAction}>
                <input type="hidden" name="id" value={venue.id} />
                <button
                  type="submit"
                  className="rounded border border-border-subtle px-2 py-1 text-xs text-muted hover:border-accent hover:text-accent"
                >
                  {venue.isActive ? "Скрыть" : "Вернуть"}
                </button>
              </form>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
