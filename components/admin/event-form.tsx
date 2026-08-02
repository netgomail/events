"use client";

import { useActionState, useEffect, useId, useState, useTransition } from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import type { Organ, Person, Venue } from "@/db/schema";
import {
  saveEventAction,
  type EventActionState,
} from "@/app/admin/(protected)/events/actions";
import {
  EMPTY_EVENT,
  eventFormSchema,
  type EventFormData,
  type EventFormValues,
} from "@/lib/event-schema";
import { organStyle } from "@/lib/organ-style";
import { VenueConflictNotice } from "@/components/admin/venue-conflict-notice";

type Props = {
  organs: Organ[];
  venues: Venue[];
  people: Person[];
  eventId?: number;
  defaultValues?: EventFormValues;
};

const INPUT =
  "w-full rounded-md border border-border-subtle bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent";

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="rounded-lg border border-border-subtle bg-surface p-4">
      <legend className="px-1 text-sm font-semibold">{title}</legend>
      {hint && <p className="mb-3 text-xs text-muted">{hint}</p>}
      <div className="space-y-3">{children}</div>
    </fieldset>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs text-red-700">{message}</p>;
}

export function EventForm({
  organs,
  venues,
  people,
  eventId,
  defaultValues,
}: Props) {
  const peopleListId = useId();
  const [state, formAction] = useActionState<EventActionState, FormData>(
    saveEventAction,
    undefined,
  );
  const [isPending, startTransition] = useTransition();

  /*
   * register() проставляет значения через ref уже после монтирования, поэтому
   * в серверной разметке поля оказались бы пустыми. Дублируем значения через
   * defaultValue/defaultChecked: так форма правки корректна и до гидратации,
   * и при отправке без JavaScript.
   */
  const initial = defaultValues ?? EMPTY_EVENT;

  const form = useForm<EventFormValues, unknown, EventFormData>({
    resolver: standardSchemaResolver(eventFormSchema),
    defaultValues: initial,
  });

  const { register, handleSubmit, control, setValue, formState } = form;

  // useWatch подписывается точечно и, в отличие от watch(), не ломает
  // мемоизацию React Compiler.
  const live = useWatch({ control });
  const attendees = live.attendees ?? [];
  const venueId = Number(live.venueId ?? 0);
  const repeatMode = live.repeatMode;
  const organId = Number(live.organId ?? 0);

  const [newAttendee, setNewAttendee] = useState("");

  // Ошибки, пришедшие с сервера, показываем рядом с полями, а не общим списком.
  useEffect(() => {
    if (state?.ok === false && state.fieldErrors) {
      for (const [name, message] of Object.entries(state.fieldErrors)) {
        form.setError(name as keyof EventFormValues, { message });
      }
    }
  }, [state, form]);

  function submit(values: EventFormData) {
    const formData = new FormData();
    if (eventId) formData.set("id", String(eventId));

    for (const [key, value] of Object.entries(values)) {
      if (key === "attendees") continue;
      if (typeof value === "boolean") {
        if (value) formData.set(key, "on");
      } else {
        formData.set(key, String(value));
      }
    }
    for (const attendee of values.attendees) formData.append("attendees", attendee);

    startTransition(() => formAction(formData));
  }

  function addAttendee() {
    const value = newAttendee.trim();
    if (!value) return;
    setValue("attendees", [...attendees, value], { shouldDirty: true });
    setNewAttendee("");
  }

  const errors = formState.errors;
  const busy = isPending || formState.isSubmitting;

  return (
    /*
     * action и onSubmit одновременно: с JS обработчик RHF отменяет событие,
     * показывает ошибки на месте и сам вызывает действие; без JS браузер
     * отправляет форму напрямую, и валидация отрабатывает на сервере.
     */
    <form action={formAction} onSubmit={handleSubmit(submit)} className="space-y-4">
      {/* Подсказки со списком сотрудников — общий datalist на все поля с ФИО. */}
      <datalist id={peopleListId}>
        {people.map((person) => (
          <option
            key={person.id}
            value={
              person.position
                ? `${person.position} ${person.shortName}`
                : person.shortName
            }
          />
        ))}
      </datalist>

      <Section
        title="Кто проводит"
        hint="Цвет определяет, как мероприятие выделяется в общем плане."
      >
        <div className="flex flex-wrap gap-2">
          {organs.map((organ) => {
            const accent = organStyle(organ.code);
            const active = organId === organ.id;
            return (
              <label
                key={organ.id}
                className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm ${
                  active ? "border-transparent text-white" : "border-border-subtle"
                }`}
                style={active ? { backgroundColor: accent.stripe } : undefined}
              >
                <input
                  type="radio"
                  value={organ.id}
                  defaultChecked={Number(initial.organId) === organ.id}
                  className="sr-only"
                  {...register("organId")}
                />
                <span
                  aria-hidden
                  className="h-3 w-3 rounded-full border border-black/20"
                  style={{ backgroundColor: organ.colorHex }}
                />
                {organ.name}
              </label>
            );
          })}
        </div>
        <FieldError message={errors.organId?.message} />

        <div className="space-y-1">
          <label htmlFor="chair" className="block text-sm font-medium">
            Руководитель или орган
          </label>
          <input
            id="chair"
            list={peopleListId}
            placeholder="Начальник УДИК Худышева О.М. либо Дума города Губкинского"
            defaultValue={initial.chair}
            className={INPUT}
            {...register("chair")}
          />
          <p className="text-xs text-muted">
            Если строка заканчивается фамилией с инициалами, запись свяжется
            с карточкой сотрудника, иначе сохранится как наименование органа.
          </p>
          <FieldError message={errors.chair?.message} />
        </div>
      </Section>

      <Section title="Повестка дня">
        <textarea
          id="agenda"
          rows={5}
          placeholder={"1. Первый вопрос\n2. Второй вопрос"}
          defaultValue={initial.agenda}
          className={`${INPUT} resize-y`}
          {...register("agenda")}
        />
        <FieldError message={errors.agenda?.message} />
      </Section>

      <Section title="Когда">
        <div className="flex flex-wrap gap-3">
          <div className="space-y-1">
            <label htmlFor="date" className="block text-sm font-medium">
              Дата
            </label>
            <input
              id="date"
              type="date"
              defaultValue={initial.date}
              className={INPUT}
              {...register("date")}
            />
            <FieldError message={errors.date?.message} />
          </div>
          <div className="space-y-1">
            <label htmlFor="startTime" className="block text-sm font-medium">
              Начало
            </label>
            <input
              id="startTime"
              type="time"
              defaultValue={initial.startTime}
              className={INPUT}
              {...register("startTime")}
            />
            <FieldError message={errors.startTime?.message} />
          </div>
          <div className="space-y-1">
            <label htmlFor="endTime" className="block text-sm font-medium">
              Окончание
            </label>
            <input
              id="endTime"
              type="time"
              defaultValue={initial.endTime}
              className={INPUT}
              {...register("endTime")}
            />
            <p className="text-xs text-muted">Не обязательно</p>
            <FieldError message={errors.endTime?.message} />
          </div>
        </div>

        {!eventId && (
          <div className="rounded-md border border-border-subtle p-3">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={repeatMode === "weekly"}
                onChange={(event) =>
                  setValue("repeatMode", event.target.checked ? "weekly" : "none")
                }
              />
              Повторять регулярно
            </label>

            {repeatMode === "weekly" && (
              <div className="mt-3 flex flex-wrap items-end gap-3">
                <div className="space-y-1">
                  <label htmlFor="repeatInterval" className="block text-xs text-muted">
                    Каждые (недель)
                  </label>
                  <input
                    id="repeatInterval"
                    type="number"
                    min={1}
                    max={12}
                    className={`${INPUT} w-24`}
                    {...register("repeatInterval")}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="repeatUntil" className="block text-xs text-muted">
                    По дату включительно
                  </label>
                  <input
                    id="repeatUntil"
                    type="date"
                    className={INPUT}
                    {...register("repeatUntil")}
                  />
                  <FieldError message={errors.repeatUntil?.message} />
                </div>
              </div>
            )}
          </div>
        )}
      </Section>

      <Section title="Где">
        <select
          defaultValue={String(initial.venueId ?? 0)}
          className={INPUT}
          {...register("venueId")}
        >
          <option value={0}>Другое место (указать вручную)</option>
          {venues.map((venue) => (
            <option key={venue.id} value={venue.id}>
              {venue.name}
            </option>
          ))}
        </select>

        {venueId === 0 && (
          <input
            placeholder="Место проведения"
            defaultValue={initial.venueText}
            className={INPUT}
            {...register("venueText")}
          />
        )}
        <FieldError message={errors.venueId?.message} />

        <VenueConflictNotice
          venueId={venueId}
          date={live.date}
          startTime={live.startTime}
          endTime={live.endTime}
          excludeId={eventId}
        />
      </Section>

      <Section title="Ответственный за проведение">
        <input
          list={peopleListId}
          placeholder="Созонтова А.В."
          defaultValue={initial.responsible}
          className={INPUT}
          {...register("responsible")}
        />
      </Section>

      <Section
        title="Список присутствующих"
        hint="Можно указывать как конкретных сотрудников, так и группы: «Члены комиссии»."
      >
        {attendees.length > 0 && (
          <ul className="space-y-1">
            {attendees.map((attendee, index) => (
              <li
                key={`${attendee}-${index}`}
                className="flex items-center gap-2 rounded-md border border-border-subtle px-2 py-1 text-sm"
              >
                {/* Участники живут в состоянии формы — без скрытого поля
                    отправка без JS потеряла бы их. */}
                <input type="hidden" name="attendees" value={attendee} />
                <span className="flex-1">{attendee}</span>
                <button
                  type="button"
                  onClick={() =>
                    setValue(
                      "attendees",
                      attendees.filter((_, i) => i !== index),
                      { shouldDirty: true },
                    )
                  }
                  className="text-muted hover:text-red-700"
                  aria-label={`Убрать ${attendee}`}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex gap-2">
          <input
            list={peopleListId}
            value={newAttendee}
            onChange={(event) => setNewAttendee(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addAttendee();
              }
            }}
            placeholder="Добавить участника"
            className={INPUT}
          />
          <button
            type="button"
            onClick={addAttendee}
            className="shrink-0 rounded-md border border-border-subtle px-3 text-sm hover:border-accent hover:text-accent"
          >
            Добавить
          </button>
        </div>
      </Section>

      <Section title="Сопровождение">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            defaultChecked={Boolean(initial.mediaCoverage)}
            {...register("mediaCoverage")}
          />
          СМИ, видео- и фотосъёмка
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            defaultChecked={Boolean(initial.techSupport)}
            {...register("techSupport")}
          />
          Звуковая и видеотрансляция
        </label>
        <div className="space-y-1">
          <label htmlFor="notes" className="block text-sm font-medium">
            Примечание
          </label>
          <textarea
            id="notes"
            rows={2}
            defaultValue={initial.notes}
            className={`${INPUT} resize-y`}
            {...register("notes")}
          />
        </div>
      </Section>

      {state?.ok === false && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <div className="sticky bottom-0 flex flex-wrap items-center gap-2 border-t border-border-subtle bg-background/95 py-3 backdrop-blur">
        <button
          type="submit"
          onClick={() => setValue("status", "published")}
          disabled={busy}
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
        >
          {busy ? "Сохраняем…" : "Опубликовать"}
        </button>
        <button
          type="submit"
          onClick={() => setValue("status", "draft")}
          disabled={busy}
          className="rounded-md border border-border-subtle px-4 py-2 text-sm hover:border-accent hover:text-accent disabled:opacity-60"
        >
          Сохранить черновик
        </button>
        <Link
          href="/admin"
          className="rounded-md px-4 py-2 text-sm text-muted hover:text-foreground"
        >
          Отмена
        </Link>
      </div>
    </form>
  );
}
