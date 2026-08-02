import type { Metadata } from "next";
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { people, venues } from "@/db/schema";
import { EventForm } from "@/components/admin/event-form";
import { listOrgans } from "@/lib/events-query";

export const metadata: Metadata = { title: "Новое мероприятие" };

export default async function NewEventPage() {
  const [organs, venueList, peopleList] = await Promise.all([
    listOrgans(),
    db
      .select()
      .from(venues)
      .where(eq(venues.isActive, true))
      .orderBy(asc(venues.sortOrder), asc(venues.name)),
    db
      .select()
      .from(people)
      .where(eq(people.isActive, true))
      .orderBy(asc(people.shortName)),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <Link href="/admin" className="text-sm text-muted hover:text-accent">
          ← К списку мероприятий
        </Link>
        <h1 className="mt-1 text-lg font-semibold">Новое мероприятие</h1>
      </div>

      <EventForm organs={organs} venues={venueList} people={peopleList} />
    </div>
  );
}
