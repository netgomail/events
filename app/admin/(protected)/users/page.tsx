import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { DirectoryForm } from "@/components/admin/directory-form";
import { createUserAction, toggleUserAction } from "@/app/admin/(protected)/directories/actions";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Пользователи" };

const ROLE_LABEL: Record<string, string> = {
  admin: "Администратор",
  editor: "Редактор",
};

export default async function UsersPage() {
  const currentUser = await getCurrentUser();
  // Управление учётными записями доступно только роли «Администратор».
  if (currentUser?.role !== "admin") notFound();

  const rows = await db.select().from(users).orderBy(asc(users.login));

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <DirectoryForm
        action={createUserAction}
        title="Новая учётная запись"
        submitLabel="Создать"
        fields={[
          { name: "login", label: "Логин", placeholder: "ivanov", required: true },
          { name: "fullName", label: "ФИО", placeholder: "Иванов Иван Иванович", required: true },
          {
            name: "role",
            label: "Роль",
            options: [
              { value: "editor", label: "Редактор — ведёт мероприятия" },
              { value: "admin", label: "Администратор — плюс учётные записи" },
            ],
          },
          {
            name: "password",
            label: "Временный пароль",
            type: "text",
            required: true,
            hint: "Сообщите его сотруднику: при первом входе система потребует сменить пароль.",
          },
        ]}
      />

      <div className="space-y-3">
        <h1 className="text-lg font-semibold">Пользователи</h1>

        <ul className="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-surface">
          {rows.map((user) => (
            <li
              key={user.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3 text-sm"
            >
              <span className={user.isActive ? "font-medium" : "font-medium text-muted line-through"}>
                {user.login}
              </span>
              <span className="text-xs text-muted">{user.fullName}</span>
              <span className="rounded bg-background px-2 py-0.5 text-[11px] text-muted">
                {ROLE_LABEL[user.role]}
              </span>
              {user.mustChangePassword && (
                <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] text-amber-900">
                  временный пароль
                </span>
              )}

              <div className="ml-auto">
                {user.id === currentUser.id ? (
                  <span className="text-xs text-muted">это вы</span>
                ) : (
                  <form action={toggleUserAction}>
                    <input type="hidden" name="id" value={user.id} />
                    <button
                      type="submit"
                      className="rounded border border-border-subtle px-2 py-1 text-xs text-muted hover:border-accent hover:text-accent"
                    >
                      {user.isActive ? "Отключить" : "Включить"}
                    </button>
                  </form>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
