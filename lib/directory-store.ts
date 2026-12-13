import "server-only";
import { eq } from "drizzle-orm";
import type { db } from "@/db";
import { eventAttendees, events, people, venues } from "@/db/schema";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

// План уже поддерживает свободный текст для всех четырёх связей.
// Сохраняем подписи до удаления записи, включая архив и черновики.
export async function removeEntry(tx: Transaction, entity: "person" | "venue", id: number) {
  if (entity === "venue") {
    const [venue] = await tx.select().from(venues).where(eq(venues.id, id)).for("update");
    if (!venue) return null;
    await tx
      .update(events)
      .set({ venueId: null, venueText: venue.name })
      .where(eq(events.venueId, id));
    await tx.delete(venues).where(eq(venues.id, id));
    return { name: venue.name };
  }

  const [person] = await tx.select().from(people).where(eq(people.id, id)).for("update");
  if (!person) return null;
  const name = person.shortName;
  const chair = person.position ? `${person.position} ${name}` : name;
  // Ограничение поля формы не должно блокировать правку старого мероприятия.
  const chairText = chair.length <= 300 ? chair : name;
  await tx
    .update(events)
    .set({ chairPersonId: null, chairText })
    .where(eq(events.chairPersonId, id));
  await tx
    .update(events)
    .set({ responsiblePersonId: null, responsibleText: name })
    .where(eq(events.responsiblePersonId, id));
  await tx
    .update(eventAttendees)
    .set({ personId: null, textValue: name })
    .where(eq(eventAttendees.personId, id));
  await tx.delete(people).where(eq(people.id, id));
  return { name };
}
