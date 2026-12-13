"use client";

import { useActionState, useEffect, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { ParticipantInput } from "@/components/admin/participant-input";
import { useController, useForm, useWatch } from "react-hook-form";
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

  const { field: chair } = useController({ control, name: "chair" });
  const { field: responsible } = useController({ control, name: "responsible" });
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

  function withParticipant(current: string[], input = participant) {
    const name = input.trim();
    if (!name || current.some((value) => value.toLowerCase() === name.toLowerCase()))
      return current;
    return [...current, name];
  }

  function addParticipant(input: string) {
    setValue("attendees", withParticipant(attendees, input), { shouldDirty: true });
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
            <ParticipantInput
              {...chair}
              label="Руководитель или орган"
              options={people}
              placeholder="Введите фамилию, должность или название органа"
              error={errors.chair?.message}
            />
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
                  {!venue.isActive && " (скрыт)"}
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
          <div className="flex items-end gap-2">
            <ParticipantInput
              name="attendees"
              label="Организации и участники"
              options={[...people, ...groups.map((name) => ({ name }))]}
              value={participant}
              onChange={setParticipant}
              onAdd={addParticipant}
              placeholder="Введите фамилию или название организации"
            />
            <button
              type="button"
              className="control min-h-11"
              aria-label="Добавить участника"
              onClick={() => addParticipant(participant)}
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
          <ParticipantInput
            {...responsible}
            value={responsible.value ?? ""}
            label="Ответственный за проведение"
            options={people}
            placeholder="Введите фамилию или должность"
            error={errors.responsible?.message}
          />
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
