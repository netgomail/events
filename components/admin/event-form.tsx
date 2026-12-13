"use client";

import { useActionState, useEffect, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { saveEventAction } from "@/app/admin/(protected)/events/actions";
import { eventFormSchema, type EventFormValues, type EventFormData } from "@/lib/event-schema";
import type { eventFormOptions } from "@/lib/event-form-options";
import { VenueConflictNotice } from "@/components/admin/venue-conflict-notice";
import { ChevronIcon, PlusIcon } from "@/components/icons";

type Props = Awaited<ReturnType<typeof eventFormOptions>> & {
  eventId?: number;
  defaultValues: EventFormValues;
};

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block min-w-0 space-y-1.5 text-sm">
      <span className="block font-medium">{label}</span>
      {children}
      {error && (
        <span role="alert" className="block text-xs text-red-700">
          {error}
        </span>
      )}
    </label>
  );
}

export function EventForm({ organs, venues, groups, people, eventId, defaultValues }: Props) {
  const [state, formAction] = useActionState(saveEventAction, undefined);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<EventFormValues, unknown, EventFormData>({
    resolver: standardSchemaResolver(eventFormSchema),
    defaultValues,
  });

  const live = useWatch({ control });
  const attendees = live.attendees ?? [];
  const venueId = Number(live.venueId);
  const [participant, setParticipant] = useState("");
  const busy = pending || isSubmitting;

  useEffect(() => {
    if (state?.ok === false && state.fieldErrors) {
      for (const [name, message] of Object.entries(state.fieldErrors)) {
        setError(name as keyof EventFormValues, { message });
      }
    }
  }, [state, setError]);

  function withParticipant(current: string[]) {
    const name = participant.trim();
    if (!name || current.some((value) => value.toLowerCase() === name.toLowerCase()))
      return current;
    return [...current, name];
  }

  function addParticipant() {
    setValue("attendees", withParticipant(attendees), { shouldDirty: true });
    setParticipant("");
  }

  function submit(values: EventFormData) {
    const data = new FormData();
    if (eventId) data.set("id", String(eventId));
    for (const [key, value] of Object.entries(values)) {
      if (key === "attendees") continue;
      if (typeof value === "boolean") {
        if (value) data.set(key, "on");
      } else data.set(key, String(value));
    }
    // Последнее введённое название сохраняется даже без отдельного нажатия «Добавить».
    for (const value of withParticipant(values.attendees)) data.append("attendees", value);
    startTransition(() => formAction(data));
  }

  return (
    <form action={formAction} onSubmit={handleSubmit(submit)} className="space-y-3">
      {eventId && <input type="hidden" name="id" value={eventId} />}
      <datalist id="people">
        {people.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      <datalist id="participants">
        {[...new Set([...groups, ...people])].map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      <section className="panel space-y-4 p-4 sm:p-5">
        <Field label="Повестка дня" error={errors.agenda?.message}>
          <textarea
            rows={2}
            maxLength={4000}
            placeholder="Название мероприятия и вопросы для обсуждения"
            className="field block resize-y"
            defaultValue={defaultValues.agenda}
            {...register("agenda")}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_2fr]">
          <div className="col-span-2 sm:col-span-1">
            <Field label="Кто проводит" error={errors.organId?.message}>
              <select
                className="field"
                defaultValue={String(defaultValues.organId)}
                {...register("organId")}
              >
                <option value="0">Выберите орган</option>
                {organs.map((organ) => (
                  <option key={organ.id} value={organ.id}>
                    {organ.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <Field label="Руководитель или орган" error={errors.chair?.message}>
              <input
                list="people"
                maxLength={300}
                placeholder="Фамилия и инициалы или название органа"
                className="field"
                defaultValue={defaultValues.chair}
                {...register("chair")}
              />
            </Field>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="col-span-2 sm:col-span-1">
            <Field label="Дата" error={errors.date?.message}>
              <input
                type="date"
                className="field"
                defaultValue={defaultValues.date}
                {...register("date")}
              />
            </Field>
          </div>
          <Field label="Начало (UTC+5)" error={errors.startTime?.message}>
            <input
              type="time"
              className="field"
              defaultValue={defaultValues.startTime}
              {...register("startTime")}
            />
          </Field>
          <Field label="Окончание" error={errors.endTime?.message}>
            <input
              type="time"
              className="field"
              defaultValue={defaultValues.endTime}
              {...register("endTime")}
            />
          </Field>
        </div>
        <div className={venueId ? "" : "grid gap-3 sm:grid-cols-2"}>
          <Field label="Зал" error={errors.venueId?.message}>
            <select
              className="field"
              defaultValue={String(defaultValues.venueId)}
              {...register("venueId")}
            >
              <option value="0">Другое место</option>
              {venues.map((venue) => (
                <option key={venue.id} value={venue.id}>
                  {venue.name}
                </option>
              ))}
            </select>
          </Field>
          {!venueId && (
            <Field label="Место проведения" error={errors.venueText?.message}>
              <input
                className="field"
                placeholder="Адрес или кабинет"
                maxLength={300}
                defaultValue={defaultValues.venueText}
                {...register("venueText")}
              />
            </Field>
          )}
        </div>
        <VenueConflictNotice
          venueId={venueId}
          date={live.date}
          startTime={live.startTime}
          endTime={live.endTime}
          excludeId={eventId}
        />
        <div className="space-y-2">
          <label htmlFor="participant" className="block text-sm font-medium">
            Организации и участники
          </label>
          <div className="flex gap-2">
            <input
              className="field"
              id="participant"
              name="attendees"
              list="participants"
              value={participant}
              maxLength={300}
              placeholder="Выберите из списка или введите название"
              onChange={(event) => setParticipant(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addParticipant();
                }
              }}
            />
            <button
              type="button"
              className="control"
              aria-label="Добавить участника"
              onClick={addParticipant}
            >
              <PlusIcon className="size-4" />
              <span className="hidden sm:inline">Добавить</span>
            </button>
          </div>
          {attendees.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {attendees.map((name, index) => (
                <li
                  key={index}
                  className="flex max-w-full items-center gap-2 rounded-lg bg-blue-50 px-2.5 py-1 text-sm text-accent"
                >
                  <input type="hidden" name="attendees" value={name} />
                  <span className="wrap-anywhere">{name}</span>
                  <button
                    type="button"
                    className="px-1 text-lg"
                    aria-label={`Убрать ${name}`}
                    onClick={() =>
                      setValue(
                        "attendees",
                        attendees.filter((_, i) => i !== index),
                        { shouldDirty: true },
                      )
                    }
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <details
        className="panel group p-4 sm:px-5"
        open={Boolean(
          defaultValues.responsible ||
          defaultValues.mediaCoverage ||
          defaultValues.techSupport ||
          defaultValues.notes,
        )}
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium">
          {eventId
            ? "Ответственный, сопровождение и примечание"
            : "Ответственный, повторы, сопровождение и примечание"}
          <ChevronIcon className="size-4 shrink-0 group-open:rotate-180" />
        </summary>
        <div className="mt-4 space-y-4 text-sm">
          <Field label="Ответственный за проведение" error={errors.responsible?.message}>
            <input
              className="field"
              list="people"
              maxLength={300}
              defaultValue={defaultValues.responsible}
              {...register("responsible")}
            />
          </Field>
          {!eventId && (
            <>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={live.repeatMode === "weekly"}
                  onChange={(e) => setValue("repeatMode", e.target.checked ? "weekly" : "none")}
                />
                Повторять регулярно
              </label>
              {live.repeatMode === "weekly" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Интервал в неделях" error={errors.repeatInterval?.message}>
                    <input
                      className="field"
                      type="number"
                      min={1}
                      max={12}
                      {...register("repeatInterval")}
                    />
                  </Field>
                  <Field label="Повторять по дату включительно" error={errors.repeatUntil?.message}>
                    <input className="field" type="date" {...register("repeatUntil")} />
                  </Field>
                </div>
              )}
            </>
          )}
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                defaultChecked={defaultValues.mediaCoverage}
                {...register("mediaCoverage")}
              />{" "}
              СМИ, фото- и видеосъёмка
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                defaultChecked={defaultValues.techSupport}
                {...register("techSupport")}
              />{" "}
              Трансляция
            </label>
          </div>
          <Field label="Примечание" error={errors.notes?.message}>
            <textarea
              className="field"
              rows={2}
              maxLength={2000}
              defaultValue={defaultValues.notes}
              {...register("notes")}
            />
          </Field>
        </div>
      </details>

      {state?.ok === false && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {state.error}
        </p>
      )}
      <div className="sticky bottom-0 flex flex-wrap items-center gap-2 bg-background/95 py-3 backdrop-blur">
        <button
          type="submit"
          name="status"
          value="published"
          onClick={() => setValue("status", "published")}
          disabled={busy}
          className="primary"
        >
          {busy ? "Сохраняем…" : "Опубликовать"}
        </button>
        <button
          type="submit"
          name="status"
          value="draft"
          onClick={() => setValue("status", "draft")}
          disabled={busy}
          className="control"
        >
          Сохранить черновик
        </button>
        <Link href="/admin" className="ml-auto px-2 text-sm text-muted hover:text-foreground">
          Отмена
        </Link>
      </div>
    </form>
  );
}
