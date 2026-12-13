"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { changeDirectory } from "@/app/admin/(protected)/directories/actions";
import { EditIcon, PlusIcon, SearchIcon, TrashIcon } from "@/components/icons";
import { normalizeKey } from "@/lib/normalize";
import { pluralEvents } from "@/lib/time";

type Entry = {
  id: number;
  name: string;
  description: string;
  values: Record<string, string | number | null>;
  usage: number;
  isActive: boolean;
};

type Props = { entity: "person" | "venue"; rows: Entry[] };
type Operation = { action: "create"; row?: never } | { action: "update" | "delete"; row: Entry };
type Field = { name: string; label: string; type?: string; placeholder?: string; min?: number };
const personFields: Field[] = [
  { name: "shortName", label: "Фамилия и инициалы", placeholder: "Петров А.В." },
  { name: "position", label: "Должность" },
  { name: "phone", label: "Телефон", type: "tel" },
  { name: "email", label: "Электронная почта", type: "email" },
];
const venueFields: Field[] = [
  { name: "name", label: "Название", placeholder: "Конференц-зал" },
  { name: "room", label: "Номер помещения" },
  { name: "floor", label: "Этаж", type: "number" },
  { name: "capacity", label: "Вместимость, чел.", type: "number", min: 1 },
];

export function Directory({ entity, rows }: Props) {
  const person = entity === "person";
  const noun = person ? "сотрудника" : "зал";
  const [query, setQuery] = useState("");
  const [hidden, setHidden] = useState(false);
  const [operation, setOperation] = useState<Operation | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, startTransition] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (operation) dialog.current?.showModal();
    else dialog.current?.close();
  }, [operation]);

  const term = normalizeKey(query);
  const visible = rows.filter(
    (row) =>
      row.isActive !== hidden &&
      (!term ||
        Object.values(row.values).some((value) =>
          normalizeKey(String(value ?? "")).includes(term),
        )),
  );
  const activeCount = rows.filter((row) => row.isActive).length;

  function open(next: Operation) {
    setNotice("");
    setError("");
    setOperation(next);
  }

  function save(data: FormData) {
    data.set("entity", entity);
    setError("");
    setNotice("");
    startTransition(async () => {
      const result = await changeDirectory(data);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      if (data.get("action") === "create") {
        setHidden(false);
        setQuery("");
      }
      setOperation(null);
      setNotice(result.ok);
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!operation) return;
    const data = new FormData(event.currentTarget);
    data.set("action", operation.action);
    if (operation.row) data.set("id", String(operation.row.id));
    save(data);
  }

  const deleting = operation?.action === "delete";
  const adding = operation?.action === "create";
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">
          {person ? "Сотрудники" : "Залы"}
        </h1>
        <button
          type="button"
          className="primary"
          aria-label={`Добавить ${noun}`}
          disabled={pending}
          onClick={() => open({ action: "create" })}
        >
          <PlusIcon />
          <span className="hidden sm:inline">Добавить {noun}</span>
        </button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-5">
          {[false, true].map((inactive) => (
            <button
              type="button"
              key={String(inactive)}
              aria-pressed={hidden === inactive}
              className="border-b-[3px] border-transparent py-2 text-sm font-semibold text-muted aria-pressed:border-accent aria-pressed:text-accent"
              onClick={() => {
                setHidden(inactive);
                setNotice("");
                setError("");
              }}
            >
              {inactive ? "Скрытые" : "Активные"}{" "}
              <span className="ml-1 font-normal tabular-nums">
                {inactive ? rows.length - activeCount : activeCount}
              </span>
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-88">
          <SearchIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            className="field pl-9"
            aria-label="Поиск"
            placeholder={
              person ? "Фамилия, должность или контакты" : "Поиск по названию или номеру зала"
            }
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setNotice("");
            }}
          />
        </div>
      </div>
      {notice && (
        <p role="status" className="rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-800">
          {notice}
        </p>
      )}
      {!operation && error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <ul className="panel divide-y divide-border-subtle">
        {!visible.length && (
          <li className="p-8 text-center text-sm text-muted">
            {term ? "Совпадений нет" : "Здесь пока нет записей"}
          </li>
        )}
        {visible.map((row) => (
          <li
            key={row.id}
            className="flex flex-wrap items-center gap-x-5 gap-y-1 px-4 py-3 text-sm sm:flex-nowrap sm:px-5"
          >
            <div className="w-full min-w-0 wrap-anywhere sm:flex-1">
              <p className="font-semibold">{row.name}</p>
              {row.description && (
                <p className="mt-0.5 text-[13px] text-muted">{row.description}</p>
              )}
              {person && (row.values.phone || row.values.email) && (
                <p className="mt-1 text-xs text-muted">
                  {[row.values.phone, row.values.email].filter(Boolean).join(" · ")}
                </p>
              )}
            </div>
            <span className="text-xs whitespace-nowrap text-muted tabular-nums">
              {row.usage} {pluralEvents(row.usage)}
            </span>
            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                onClick={() => open({ action: "update", row })}
                disabled={pending}
                className="flex h-9 items-center gap-1.5 rounded-lg px-2 font-medium text-accent hover:bg-blue-50"
                title="Редактировать"
                aria-label={`Редактировать ${row.name}`}
              >
                <EditIcon />
                <span className="hidden md:inline">Изменить</span>
              </button>
              <button
                type="button"
                disabled={pending}
                className="h-9 rounded-lg px-2 text-muted hover:bg-background hover:text-foreground"
                onClick={() => {
                  const data = new FormData();
                  data.set("id", String(row.id));
                  data.set("action", row.isActive ? "hide" : "restore");
                  save(data);
                }}
              >
                {row.isActive ? "Скрыть" : "Вернуть"}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => open({ action: "delete", row })}
                className="grid size-9 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-700"
                aria-label={`Удалить ${row.name}`}
                title="Удалить"
              >
                <TrashIcon className="size-4.5" />
              </button>
            </div>
          </li>
        ))}
      </ul>
      <dialog
        ref={dialog}
        aria-labelledby="entry-title"
        onCancel={(event) => {
          event.preventDefault();
          if (!pending) setOperation(null);
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl p-5 text-foreground shadow-xl backdrop:bg-slate-950/35 sm:p-6"
      >
        {operation && (
          <form onSubmit={submit} className="space-y-4">
            <h2 id="entry-title" className="text-xl font-semibold">
              {deleting ? "Удалить" : adding ? "Добавить" : "Изменить"} {noun}
              {deleting && "?"}
            </h2>
            {deleting ? (
              <div className="space-y-2 text-sm">
                <p className="font-medium wrap-anywhere">{operation.row.name}</p>
                <p>Запись будет удалена из справочника без возможности восстановления.</p>
              </div>
            ) : (
              (person ? personFields : venueFields).map((field, index) => (
                <label key={field.name} className="block text-sm font-medium">
                  {field.label}
                  <input
                    name={field.name}
                    type={field.type ?? "text"}
                    min={field.min}
                    required={index === 0}
                    defaultValue={operation.row?.values[field.name] ?? ""}
                    placeholder={field.placeholder}
                    className="field mt-1.5 block font-normal"
                  />
                </label>
              ))
            )}
            {!!operation.row?.usage && (
              <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                Связанных мероприятий — {operation.row.usage}.{" "}
                {deleting
                  ? person
                    ? "В плане сохранится имя сотрудника. Связь со справочником исчезнет."
                    : "В плане сохранится название. Проверка занятости этого зала перестанет работать."
                  : "Изменения отразятся в плане и архиве."}
              </div>
            )}
            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                className="control"
                disabled={pending}
                onClick={() => setOperation(null)}
              >
                Отмена
              </button>
              <button
                type="submit"
                disabled={pending}
                className={
                  deleting ? "primary border-red-700 bg-red-700 hover:bg-red-800" : "primary"
                }
              >
                {pending ? "Подождите…" : deleting ? "Удалить" : adding ? "Добавить" : "Сохранить"}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
