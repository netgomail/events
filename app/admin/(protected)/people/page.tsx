import type { Metadata } from "next";
import { asc, sql } from "drizzle-orm";
import { db } from "@/db";
import { events, people } from "@/db/schema";
import { DirectoryForm } from "@/components/admin/directory-form";
import { savePersonAction, togglePersonAction } from "@/app/admin/(protected)/directories/actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Сотрудники" };

export default async function PeoplePage() {
  const rows = await db
    .select({
      id: people.id,
      shortName: people.shortName,
      position: people.position,
      phone: people.phone,
      isActive: people.isActive,
      // Сколько мероприятий ссылается на сотрудника — видно, кого нельзя терять.
      usage: sql<number>`(
        select count(*) from ${events}
        where ${events.chairPersonId} = ${people.id}
           or ${events.responsiblePersonId} = ${people.id}
      )`,
    })
    .from(people)
    .orderBy(asc(people.shortName));

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <DirectoryForm
        action={savePersonAction}
        title="Добавить сотрудника"
        submitLabel="Добавить"
        fields={[
          {
            name: "shortName",
            label: "Фамилия и инициалы",
            placeholder: "Першин А.В.",
            required: true,
            hint: "Именно в этом виде фамилия попадает в план мероприятий.",
          },
          {
            name: "position",
            label: "Должность",
            placeholder: "Заместитель главы Администрации города",
          },
          { name: "phone", label: "Телефон" },
          { name: "email", label: "Электронная почта", type: "email" },
        ]}
      />

      <div className="space-y-3">
        <h1 className="text-lg font-semibold">
          Сотрудники{" "}
          <span className="text-sm font-normal text-muted tabular-nums">
            {rows.length}
          </span>
        </h1>

        <ul className="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-surface">
          {rows.map((person) => (
            <li
              key={person.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3 text-sm"
            >
              <span className={person.isActive ? "font-medium" : "font-medium text-muted line-through"}>
                {person.shortName}
              </span>
              {person.position && (
                <span className="min-w-0 flex-1 truncate text-xs text-muted">
                  {person.position}
                </span>
              )}
              <span className="ml-auto text-xs text-muted tabular-nums">
                мероприятий: {person.usage}
              </span>
              <form action={togglePersonAction}>
                <input type="hidden" name="id" value={person.id} />
                <button
                  type="submit"
                  className="rounded border border-border-subtle px-2 py-1 text-xs text-muted hover:border-accent hover:text-accent"
                >
                  {person.isActive ? "Скрыть" : "Вернуть"}
                </button>
              </form>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
