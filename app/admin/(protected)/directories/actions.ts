"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { people, users, venues } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { personSchema, venueSchema } from "@/lib/directory-schema";
import { removeEntry } from "@/lib/directory-store";
import { hashPassword } from "@/lib/password";

export type DirectoryState = { error?: string; ok?: string } | undefined;

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (user.mustChangePassword) redirect("/admin/change-password");
  return user;
}

const commandSchema = z.object({
  entity: z.enum(["person", "venue"]),
  action: z.enum(["create", "update", "delete", "hide", "restore"]),
  id: z.coerce.number().int().min(1).max(2147483647).optional(),
});

export async function changeDirectory(
  formData: FormData,
): Promise<{ error: string } | { ok: string }> {
  const user = await requireUser();
  const input = Object.fromEntries(formData);
  const command = commandSchema.safeParse(input);
  if (!command.success) return { error: "Некорректный запрос" };
  const { entity, action, id } = command.data;
  if ((action === "create") !== (id === undefined)) return { error: "Проверьте номер записи" };

  const person = entity === "person";
  const table = person ? people : venues;
  const missing = { error: "Запись уже удалена. Обновите страницу." };
  let result;
  try {
    result = await db.transaction(async (tx) => {
      if (action === "delete" && id) {
        const diff = await removeEntry(tx, entity, id);
        if (!diff) return missing;
        await writeAudit({ userId: user.id, entity, entityId: id, action, diff }, tx);
        return { ok: "Запись удалена из справочника" };
      }
      if ((action === "hide" || action === "restore") && id) {
        const diff = { isActive: action === "restore" };
        const [row] = await tx
          .update(table)
          .set(diff)
          .where(eq(table.id, id))
          .returning({ id: table.id });
        if (!row) return missing;
        await writeAudit({ userId: user.id, entity, entityId: id, action: "update", diff }, tx);
        return { ok: diff.isActive ? "Запись снова доступна" : "Запись скрыта" };
      }

      const parsed = (person ? personSchema : venueSchema).safeParse(input);
      if (!parsed.success) return { error: parsed.error.issues[0].message };
      const values = parsed.data;
      let saved;
      if ("shortName" in values) {
        saved = id
          ? await tx
              .update(people)
              .set(values)
              .where(eq(people.id, id))
              .returning({ id: people.id })
          : await tx.insert(people).values(values).returning({ id: people.id });
      } else {
        saved = id
          ? await tx
              .update(venues)
              .set(values)
              .where(eq(venues.id, id))
              .returning({ id: venues.id })
          : await tx.insert(venues).values(values).returning({ id: venues.id });
      }
      if (!saved.length) return missing;
      await writeAudit(
        {
          userId: user.id,
          entity,
          entityId: saved[0].id,
          action: id ? "update" : "create",
          diff: values,
        },
        tx,
      );
      return { ok: id ? "Изменения сохранены" : person ? "Сотрудник добавлен" : "Зал добавлен" };
    });
  } catch (error) {
    const cause = error instanceof Error ? (error.cause ?? error) : error;
    if (cause && typeof cause === "object" && "code" in cause && cause.code === "23505") {
      return {
        error: person
          ? "Сотрудник с такими фамилией и инициалами уже есть в справочнике"
          : "Зал с таким названием уже есть в справочнике",
      };
    }
    return { error: "Не удалось сохранить изменения. Обновите страницу и попробуйте ещё раз." };
  }
  if ("ok" in result) {
    revalidatePath(person ? "/admin/people" : "/admin/venues");
    revalidatePath("/admin");
    revalidatePath("/admin/events/new");
    revalidatePath("/admin/events/[id]/edit", "page");
    revalidatePath("/events/[id]", "page");
    revalidatePath("/");
    revalidatePath("/archive");
  }
  return result;
}

/* --------------------------- Пользователи --------------------------- */

const userSchema = z.object({
  login: z
    .string()
    .trim()
    .min(3, "Логин не короче 3 символов")
    .regex(/^[a-zA-Z0-9._-]+$/, "Логин: латиница, цифры, точка, дефис, подчёркивание"),
  fullName: z.string().trim().min(3, "Укажите ФИО"),
  role: z.enum(["admin", "editor"]),
  password: z.string().min(10, "Временный пароль не короче 10 символов"),
});

export async function createUserAction(
  _prev: DirectoryState,
  formData: FormData,
): Promise<DirectoryState> {
  const user = await requireUser();
  if (user.role !== "admin") return { error: "Недостаточно прав" };

  const parsed = userSchema.safeParse({
    login: field(formData, "login"),
    fullName: field(formData, "fullName"),
    role: field(formData, "role") || "editor",
    password: field(formData, "password"),
  });

  if (!parsed.success) return { error: parsed.error.issues[0].message };

  try {
    const [created] = await db
      .insert(users)
      .values({
        login: parsed.data.login,
        fullName: parsed.data.fullName,
        role: parsed.data.role,
        passwordHash: await hashPassword(parsed.data.password),
        // Временный пароль знает создавший — владелец обязан его сменить.
        mustChangePassword: true,
      })
      .returning({ id: users.id });

    await writeAudit({
      userId: user.id,
      entity: "user",
      entityId: created.id,
      action: "create",
      diff: { login: parsed.data.login, role: parsed.data.role },
    });
  } catch {
    return { error: "Пользователь с таким логином уже существует" };
  }

  revalidatePath("/admin/users");
  return { ok: "Учётная запись создана" };
}

export async function toggleUserAction(formData: FormData): Promise<void> {
  const currentUser = await requireUser();
  if (currentUser.role !== "admin") return;

  const id = Number(formData.get("id"));
  // Отключить самого себя нельзя — иначе можно потерять доступ к админке.
  if (!Number.isInteger(id) || id === currentUser.id) return;

  const [target] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!target) return;

  await db.update(users).set({ isActive: !target.isActive }).where(eq(users.id, id));
  await writeAudit({
    userId: currentUser.id,
    entity: "user",
    entityId: id,
    action: "update",
    diff: { isActive: !target.isActive },
  });

  revalidatePath("/admin/users");
}
