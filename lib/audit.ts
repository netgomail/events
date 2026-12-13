import "server-only";
import { db } from "@/db";
import { auditLog } from "@/db/schema";

type Action = "create" | "update" | "delete";

/**
 * Кто, что и когда изменил. Для муниципального реестра это требование
 * к прослеживаемости, а не удобство разработчика.
 */
export async function writeAudit(
  params: {
    userId: number;
    entity: string;
    entityId: number | null;
    action: Action;
    diff?: unknown;
  },
  connection: Pick<typeof db, "insert"> = db,
): Promise<void> {
  await connection.insert(auditLog).values({
    userId: params.userId,
    entity: params.entity,
    entityId: params.entityId,
    action: params.action,
    diff: params.diff ?? null,
  });
}

/** Только изменившиеся поля — журнал не должен дублировать всю запись. */
export function diffOf<T extends Record<string, unknown>>(
  before: T,
  after: T,
): Record<string, { было: unknown; стало: unknown }> {
  const diff: Record<string, { было: unknown; стало: unknown }> = {};
  for (const key of Object.keys(after)) {
    const from = before[key];
    const to = after[key];
    const same =
      from instanceof Date && to instanceof Date
        ? from.getTime() === to.getTime()
        : JSON.stringify(from) === JSON.stringify(to);
    if (!same) diff[key] = { было: from ?? null, стало: to ?? null };
  }
  return diff;
}
