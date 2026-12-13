import type { Metadata } from "next";
import { asc, countDistinct, eq } from "drizzle-orm";
import { db } from "@/db";
import { eventAttendees, events, people } from "@/db/schema";
import { Directory } from "@/components/admin/directory";

export const metadata: Metadata = { title: "Сотрудники" };

export default async function PeoplePage() {
  // Один сотрудник может вести мероприятие и одновременно входить в список участников.
  const roles = db
    .select({ personId: events.chairPersonId, eventId: events.id })
    .from(events)
    .unionAll(db.select({ personId: events.responsiblePersonId, eventId: events.id }).from(events))
    .unionAll(
      db
        .select({ personId: eventAttendees.personId, eventId: eventAttendees.eventId })
        .from(eventAttendees),
    )
    .as("roles");
  const rows = await db
    .select({
      id: people.id,
      shortName: people.shortName,
      position: people.position,
      phone: people.phone,
      email: people.email,
      isActive: people.isActive,
      usage: countDistinct(roles.eventId),
    })
    .from(people)
    .leftJoin(roles, eq(people.id, roles.personId))
    .groupBy(people.id)
    .orderBy(asc(people.shortName));

  return (
    <Directory
      entity="person"
      rows={rows.map(({ id, isActive, usage, ...values }) => ({
        id,
        isActive,
        usage,
        values,
        name: values.shortName,
        description: values.position ?? "",
      }))}
    />
  );
}
