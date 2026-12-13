"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  createSession,
  destroySession,
  getCurrentUser,
  revokeUserSessions,
} from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";

export type ActionState = { error?: string } | undefined;

/**
 * FormData.get() возвращает null для отсутствующего поля, а File — для файлов.
 * Приводим к строке, иначе zod ругается «expected string, received null»
 * вместо понятного пользователю сообщения.
 */
function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

const loginSchema = z.object({
  login: z.string().trim().min(1, "Введите логин"),
  password: z.string().min(1, "Введите пароль"),
  next: z.string(),
});

export async function loginAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    login: field(formData, "login"),
    password: field(formData, "password"),
    next: field(formData, "next"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const headerList = await headers();
  const ip = headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const limit = checkRateLimit(`login:${ip}`);
  if (!limit.allowed) {
    return {
      error: `Слишком много попыток входа. Повторите через ${limit.retryAfterSeconds} с.`,
    };
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.login, parsed.data.login))
    .limit(1);

  // Ответ одинаковый и для несуществующего логина, и для неверного пароля —
  // чтобы нельзя было перебором выяснить список учётных записей.
  const ok =
    user && user.isActive && (await verifyPassword(parsed.data.password, user.passwordHash));

  if (!ok) {
    return { error: "Неверный логин или пароль" };
  }

  resetRateLimit(`login:${ip}`);
  await createSession(user.id);
  await db
    .update(users)
    .set({ lastLoginAt: new Date() })
    .where(eq(users.id, user.id));

  const target = sanitizeNext(parsed.data.next);
  if (user.mustChangePassword) {
    redirect(`/admin/change-password?next=${encodeURIComponent(target)}`);
  }
  redirect(target);
}

/** Открытый редирект недопустим: принимаем только внутренние пути админки. */
function sanitizeNext(next: string): string {
  if (!/^\/admin(?:\/[a-z0-9-]+)*$/.test(next)) return "/admin";
  return next;
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/admin/login");
}

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Введите текущий пароль"),
    newPassword: z
      .string()
      .min(10, "Новый пароль должен быть не короче 10 символов"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Пароли не совпадают",
    path: ["confirmPassword"],
  });

export async function changePasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");

  const parsed = passwordSchema.safeParse({
    currentPassword: field(formData, "currentPassword"),
    newPassword: field(formData, "newPassword"),
    confirmPassword: field(formData, "confirmPassword"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  if (!(await verifyPassword(parsed.data.currentPassword, user.passwordHash))) {
    return { error: "Текущий пароль указан неверно" };
  }

  await db
    .update(users)
    .set({
      passwordHash: await hashPassword(parsed.data.newPassword),
      mustChangePassword: false,
    })
    .where(eq(users.id, user.id));

  // Старые сессии (в том числе на других устройствах) больше не действуют.
  await revokeUserSessions(user.id);
  await createSession(user.id);

  redirect(sanitizeNext(field(formData, "next")));
}
