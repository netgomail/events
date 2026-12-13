"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { eventAttendees, events } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { diffOf, writeAudit } from "@/lib/audit";
import { eventFormSchema, type EventFormData } from "@/lib/event-schema";
import { resolveParticipant } from "@/lib/people-registry";
import { dayKey, fromLocalParts } from "@/lib/time";

export type EventActionState =
  | { ok: true; createdCount: number }
  | { ok: false; error: string; fieldErrors?: Record<string, string> }
  | undefined;

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function parseForm(formData: FormData) {
  return eventFormSchema.safeParse({
    organId: field(formData, "organId"),
    chair: field(formData, "chair"),
    agenda: field(formData, "agenda"),
    date: field(formData, "date"),
    startTime: field(formData, "startTime"),
    endTime: field(formData, "endTime"),
    venueId: field(formData, "venueId") || 0,
    venueText: field(formData, "venueText"),
    responsible: field(formData, "responsible"),
    attendees: formData
      .getAll("attendees")
      .map((value) => (typeof value === "string" ? value : ""))
      .filter((value) => value.trim().length > 0),
    mediaCoverage: formData.get("mediaCoverage") !== null,
    techSupport: formData.get("techSupport") !== null,
    status: field(formData, "status") || "draft",
    notes: field(formData, "notes"),
    repeatMode: field(formData, "repeatMode") || "none",
    repeatInterval: field(formData, "repeatInterval") || 2,
    repeatUntil: field(formData, "repeatUntil"),
  });
}

/**
 * Даты серии: первое мероприятие и далее каждые N недель, пока не пройдена
 * дата окончания. Ограничение в 200 записей — предохранитель от опечатки
 * вроде «повторять до 2126 года».
 */
function seriesDates(data: EventFormData): string[] {
  if (data.repeatMode === "none" || !data.repeatUntil) return [data.date];

  const dates: string[] = [];
  const until = new Date(`${data.repeatUntil}T00:00:00Z`);
  const cursor = new Date(`${data.date}T00:00:00Z`);

  while (cursor <= until && dates.length < 200) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 7 * data.repeatInterval);
  }

  return dates;
}

async function requireEditor() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (user.mustChangePassword) redirect("/admin/change-password");
  return user;
}

export async function saveEventAction(
  _prev: EventActionState,
  formData: FormData,
): Promise<EventActionState> {
  const user = await requireEditor();

  const parsed = parseForm(formData);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false, error: "Проверьте заполнение формы", fieldErrors };
  }

  const data = parsed.data;
  const idValue = field(formData, "id");
  const eventId = idValue ? Number(idValue) : null;

  if (eventId !== null && (!Number.isSafeInteger(eventId) || eventId <= 0)) {
    return { ok: false, error: "Некорректный номер мероприятия" };
  }
  const dates = eventId ? [data.date] : seriesDates(data);
  const groupId = dates.length > 1 ? randomUUID() : null;

  // Серия, участники и журнал фиксируются только вместе. Участники одинаковы
  // во всей серии, поэтому достаточно найти их в справочнике один раз.
  const saved = await db.transaction(async (tx) => {
    const [before] = eventId
      ? await tx.select().from(events).where(eq(events.id, eventId)).for("update")
      : [];
    if (eventId && !before) return false;

    const chair = await resolveParticipant(data.chair, tx, before?.chairText);
    const responsible = await resolveParticipant(data.responsible, tx, before?.responsibleText);
    const existing =
      before && data.attendees.length
        ? await tx
            .select({ text: eventAttendees.textValue })
            .from(eventAttendees)
            .where(eq(eventAttendees.eventId, before.id))
        : [];
    const freeText = new Set(existing.map((row) => row.text));
    const participants = [];
    for (const [sortOrder, raw] of data.attendees.entries()) {
      const person = await resolveParticipant(raw, tx, freeText.has(raw) ? raw : null);
      if (person)
        participants.push({ personId: person.personId, textValue: person.text, sortOrder });
    }
    for (const date of dates) {
      const values = {
        organId: data.organId,
        chairPersonId: chair?.personId ?? null,
        chairText: chair?.text ?? null,
        agenda: data.agenda,
        startsAt: fromLocalParts(date, data.startTime),
        endsAt: data.endTime ? fromLocalParts(date, data.endTime) : null,
        venueId: data.venueId || null,
        venueText: data.venueId ? null : data.venueText || null,
        responsiblePersonId: responsible?.personId ?? null,
        responsibleText: responsible?.text ?? null,
        mediaCoverage: data.mediaCoverage,
        techSupport: data.techSupport,
        status: data.status,
        notes: data.notes || null,
        updatedBy: user.id,
      };
      let id: number;
      if (before) {
        id = before.id;
        await tx
          .update(events)
          .set({ ...values, updatedAt: new Date() })
          .where(eq(events.id, id));
        await tx.delete(eventAttendees).where(eq(eventAttendees.eventId, id));
      } else {
        const [created] = await tx
          .insert(events)
          .values({ ...values, recurrenceGroupId: groupId, createdBy: user.id })
          .returning({ id: events.id });
        id = created.id;
      }
      if (participants.length) {
        await tx
          .insert(eventAttendees)
          .values(participants.map((row) => ({ ...row, eventId: id })));
      }
      await writeAudit(
        {
          userId: user.id,
          entity: "event",
          entityId: id,
          action: before ? "update" : "create",
          diff: before ? diffOf<Record<string, unknown>>(before, values) : values,
        },
        tx,
      );
    }
    return true;
  });

  if (!saved) return { ok: false, error: "Мероприятие не найдено" };
  revalidatePath("/");
  revalidatePath("/archive");
  revalidatePath("/admin");
  const scope = data.date < dayKey(new Date()) ? "&scope=past" : "";
  redirect(`/admin?${eventId ? "updated=1" : "created=" + dates.length}${scope}`);
}

export async function setEventStatusAction(formData: FormData): Promise<void> {
  const user = await requireEditor();

  const id = Number(formData.get("id"));
  const status = String(formData.get("status"));
  if (!Number.isInteger(id) || !["draft", "published", "cancelled"].includes(status)) {
    return;
  }

  await db
    .update(events)
    .set({
      status: status as "draft" | "published" | "cancelled",
      updatedBy: user.id,
      updatedAt: new Date(),
    })
    .where(eq(events.id, id));

  await writeAudit({
    userId: user.id,
    entity: "event",
    entityId: id,
    action: "update",
    diff: { status },
  });

  revalidatePath("/");
  revalidatePath("/admin");
}

export async function deleteEventAction(formData: FormData): Promise<void> {
  const user = await requireEditor();

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;

  await db.delete(events).where(eq(events.id, id));
  await writeAudit({ userId: user.id, entity: "event", entityId: id, action: "delete" });

  revalidatePath("/");
  revalidatePath("/admin");
  // Без перехода админ остался бы на странице удалённой записи, то есть на 404.
  redirect("/admin?deleted=1");
}

/** Удаляет всю серию повторов целиком. */
export async function deleteSeriesAction(formData: FormData): Promise<void> {
  const user = await requireEditor();

  const groupId = String(formData.get("groupId") ?? "");
  if (!groupId) return;

  const removed = await db
    .delete(events)
    .where(eq(events.recurrenceGroupId, groupId))
    .returning({ id: events.id });

  await writeAudit({
    userId: user.id,
    entity: "event",
    entityId: null,
    action: "delete",
    diff: { серия: groupId, удалено: removed.length },
  });

  revalidatePath("/");
  revalidatePath("/admin");
  redirect(`/admin?deleted=${removed.length}`);
}

/** Дублирование: типовые совещания отличаются только датой. */
export async function duplicateEventAction(formData: FormData): Promise<void> {
  const user = await requireEditor();

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;

  const [source] = await db.select().from(events).where(eq(events.id, id)).limit(1);
  if (!source) return;

  // id и legacyHash у копии должны быть свои: первый выдаст база,
  // второй принадлежит строке исходной выгрузки и не дублируется.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id: _id, legacyHash: _legacyHash, ...rest } = source;
  const [copy] = await db
    .insert(events)
    .values({
      ...rest,
      status: "draft",
      recurrenceGroupId: null,
      legacyHash: null,
      createdBy: user.id,
      updatedBy: user.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning({ id: events.id });

  const attendees = await db.select().from(eventAttendees).where(eq(eventAttendees.eventId, id));

  if (attendees.length > 0) {
    await db.insert(eventAttendees).values(
      attendees.map((a) => ({
        eventId: copy.id,
        personId: a.personId,
        textValue: a.textValue,
        sortOrder: a.sortOrder,
      })),
    );
  }

  await writeAudit({
    userId: user.id,
    entity: "event",
    entityId: copy.id,
    action: "create",
    diff: { копия_с: id },
  });

  redirect(`/admin/events/${copy.id}/edit`);
}
