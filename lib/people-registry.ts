import "server-only";
import { eq } from "drizzle-orm";
import type { db } from "@/db";
import { people } from "@/db/schema";
import { collapseWhitespace, normalizeKey, splitPositionAndName } from "@/lib/normalize";

export type ResolvedParticipant =
  | { personId: number; text: null }
  | { personId: null; text: string };

/**
 * Превращает строку из формы в ссылку на справочник.
 * «Начальник УДИК Худышева О.М.» → сотрудник (заводится, если новый),
 * «Члены комиссии» → свободный текст.
 *
 * Та же логика используется импортом, поэтому записи из старой системы
 * и новые записи ссылаются на одни и те же карточки сотрудников.
 */
export async function resolveParticipant(
  raw: string,
  connection: Pick<typeof db, "select" | "insert" | "update">,
): Promise<ResolvedParticipant | null> {
  const value = collapseWhitespace(raw);
  if (!value) return null;

  const parsed = splitPositionAndName(value);
  if (!parsed) return { personId: null, text: value };

  const key = normalizeKey(parsed.shortName);
  const [existing] = await connection
    .select({ id: people.id, position: people.position })
    .from(people)
    .where(eq(people.normalizedName, key))
    .limit(1);

  if (existing) {
    // Должность могли уточнить прямо в форме — сохраняем свежую.
    if (parsed.position && parsed.position !== existing.position) {
      await connection
        .update(people)
        .set({ position: parsed.position })
        .where(eq(people.id, existing.id));
    }
    return { personId: existing.id, text: null };
  }

  const [created] = await connection
    .insert(people)
    .values({
      lastName: parsed.lastName,
      shortName: parsed.shortName,
      normalizedName: key,
      position: parsed.position,
    })
    .returning({ id: people.id });

  return { personId: created.id, text: null };
}

/** Как показать сотрудника в поле формы: «Начальник УДИК Худышева О.М.». */
export function participantToInput(
  shortName: string | null,
  position: string | null,
  fallbackText: string | null,
): string {
  if (!shortName) return fallbackText ?? "";
  return position ? `${position} ${shortName}` : shortName;
}
