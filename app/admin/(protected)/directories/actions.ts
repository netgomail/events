"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { people, users, venues } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { collapseWhitespace, normalizeKey, splitPositionAndName } from "@/lib/normalize";
import { hashPassword } from "@/lib/password";

export type DirectoryState = { error?: string; ok?: string } | undefined;

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  return user;
}

/* ---------------------------- Сотрудники ---------------------------- */

export async function savePersonAction(
  _prev: DirectoryState,
  formData: FormData,
): Promise<DirectoryState> {
  const user = await requireUser();

  const id = Number(field(formData, "id")) || null;
  const shortName = collapseWhitespace(field(formData, "shortName"));
  const position = field(formData, "position") || null;

  const parsed = splitPositionAndName(shortName);
  if (!parsed) {
    return { error: "Укажите фамилию с инициалами, например «Першин А.В.»" };
  }

  const values = {
    lastName: parsed.lastName,
    shortName: parsed.shortName,
    normalizedName: normalizeKey(parsed.shortName),
    position,
    phone: field(formData, "phone") || null,
    email: field(formData, "email") || null,
  };

  try {
    if (id) {
      await db.update(people).set(values).where(eq(people.id, id));
      await writeAudit({ userId: user.id, entity: "person", entityId: id, action: "update", diff: values });
    } else {
      const [created] = await db.insert(people).values(values).returning({ id: people.id });
      await writeAudit({ userId: user.id, entity: "person", entityId: created.id, action: "create", diff: values });
    }
  } catch {
    return { error: "Сотрудник с такой фамилией и инициалами уже есть в справочнике" };
  }

  revalidatePath("/admin/people");
  return { ok: "Сохранено" };
}

export async function togglePersonAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;

  const [person] = await db.select().from(people).where(eq(people.id, id)).limit(1);
  if (!person) return;

  // Сотрудников не удаляем: на них ссылаются мероприятия за все годы.
  await db.update(people).set({ isActive: !person.isActive }).where(eq(people.id, id));
  await writeAudit({
    userId: user.id,
    entity: "person",
    entityId: id,
    action: "update",
    diff: { isActive: !person.isActive },
  });

  revalidatePath("/admin/people");
}

/* ------------------------------- Залы ------------------------------- */

export async function saveVenueAction(
  _prev: DirectoryState,
  formData: FormData,
): Promise<DirectoryState> {
  const user = await requireUser();

  const id = Number(field(formData, "id")) || null;
  const name = collapseWhitespace(field(formData, "name"));
  if (name.length < 3) return { error: "Укажите название зала" };

  const values = {
    name,
    normalizedName: normalizeKey(name),
    room: field(formData, "room") || null,
    floor: Number(field(formData, "floor")) || null,
    capacity: Number(field(formData, "capacity")) || null,
  };

  try {
    if (id) {
      await db.update(venues).set(values).where(eq(venues.id, id));
      await writeAudit({ userId: user.id, entity: "venue", entityId: id, action: "update", diff: values });
    } else {
      const [created] = await db.insert(venues).values(values).returning({ id: venues.id });
      await writeAudit({ userId: user.id, entity: "venue", entityId: created.id, action: "create", diff: values });
    }
  } catch {
    return { error: "Зал с таким названием уже есть в справочнике" };
  }

  revalidatePath("/admin/venues");
  return { ok: "Сохранено" };
}

export async function toggleVenueAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;

  const [venue] = await db.select().from(venues).where(eq(venues.id, id)).limit(1);
  if (!venue) return;

  await db.update(venues).set({ isActive: !venue.isActive }).where(eq(venues.id, id));
  await writeAudit({
    userId: user.id,
    entity: "venue",
    entityId: id,
    action: "update",
    diff: { isActive: !venue.isActive },
  });

  revalidatePath("/admin/venues");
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
