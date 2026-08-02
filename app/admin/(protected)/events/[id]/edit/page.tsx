import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { eventAttendees, events, people, venues } from "@/db/schema";
import { EventForm } from "@/components/admin/event-form";
import { DeleteEventButtons } from "@/components/admin/delete-event-buttons";
import { listOrgans } from "@/lib/events-query";
import type { EventFormValues } from "@/lib/event-schema";
import { participantToInput } from "@/lib/people-registry";
import { toDateInputValue, toTimeInputValue } from "@/lib/time";

export const metadata: Metadata = { title: "Правка мероприятия" };

const chairPerson = alias(people, "chair_person");
const responsiblePerson = alias(people, "responsible_person");

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId <= 0) notFound();

  const [row] = await db
    .select({
      event: events,
      chairShortName: chairPerson.shortName,
      chairPosition: chairPerson.position,
      responsibleShortName: responsiblePerson.shortName,
      responsiblePosition: responsiblePerson.position,
    })
    .from(events)
    .leftJoin(chairPerson, eq(chairPerson.id, events.chairPersonId))
    .leftJoin(responsiblePerson, eq(responsiblePerson.id, events.responsiblePersonId))
    .where(eq(events.id, eventId))
    .limit(1);

  if (!row) notFound();

  const [organs, venueList, peopleList, attendeeRows] = await Promise.all([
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
    db
      .select({ textValue: eventAttendees.textValue, shortName: people.shortName })
      .from(eventAttendees)
      .leftJoin(people, eq(people.id, eventAttendees.personId))
      .where(eq(eventAttendees.eventId, eventId))
      .orderBy(asc(eventAttendees.sortOrder)),
  ]);

  const event = row.event;

  const defaultValues: EventFormValues = {
    organId: event.organId,
    chair: participantToInput(row.chairShortName, row.chairPosition, event.chairText),
    agenda: event.agenda,
    date: toDateInputValue(event.startsAt),
    startTime: toTimeInputValue(event.startsAt),
    endTime: event.endsAt ? toTimeInputValue(event.endsAt) : "",
    venueId: event.venueId ?? 0,
    venueText: event.venueText ?? "",
    responsible: participantToInput(
      row.responsibleShortName,
      row.responsiblePosition,
      event.responsibleText,
    ),
    attendees: attendeeRows
      .map((a) => a.shortName ?? a.textValue)
      .filter((v): v is string => Boolean(v)),
    mediaCoverage: event.mediaCoverage,
    techSupport: event.techSupport,
    status: event.status,
    notes: event.notes ?? "",
    repeatMode: "none",
    repeatInterval: 2,
    repeatUntil: "",
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <Link href="/admin" className="text-sm text-muted hover:text-accent">
          ← К списку мероприятий
        </Link>
        <h1 className="mt-1 text-lg font-semibold">Правка мероприятия</h1>
        {event.recurrenceGroupId && (
          <p className="mt-1 text-xs text-muted">
            Мероприятие входит в серию повторов. Правка меняет только эту запись.
          </p>
        )}
      </div>

      <EventForm
        organs={organs}
        venues={venueList}
        people={peopleList}
        eventId={eventId}
        defaultValues={defaultValues}
      />

      <DeleteEventButtons
        eventId={eventId}
        recurrenceGroupId={event.recurrenceGroupId}
      />
    </div>
  );
}
