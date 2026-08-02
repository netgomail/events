"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { DirectoryState } from "@/app/admin/(protected)/directories/actions";

export type DirectoryField = {
  name: string;
  label: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
  options?: { value: string; label: string }[];
  hint?: string;
};

const INPUT =
  "w-full rounded-md border border-border-subtle bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
    >
      {pending ? "Сохраняем…" : label}
    </button>
  );
}

/** Общая форма добавления для всех справочников — они отличаются лишь полями. */
export function DirectoryForm({
  action,
  fields,
  submitLabel,
  title,
}: {
  action: (prev: DirectoryState, formData: FormData) => Promise<DirectoryState>;
  fields: DirectoryField[];
  submitLabel: string;
  title: string;
}) {
  const [state, formAction] = useActionState<DirectoryState, FormData>(
    action,
    undefined,
  );

  return (
    <form
      action={formAction}
      className="space-y-3 rounded-lg border border-border-subtle bg-surface p-4"
    >
      <h2 className="text-sm font-semibold">{title}</h2>

      {fields.map((field) => (
        <div key={field.name} className="space-y-1">
          <label htmlFor={field.name} className="block text-sm font-medium">
            {field.label}
          </label>
          {field.options ? (
            <select id={field.name} name={field.name} className={INPUT}>
              {field.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ) : (
            <input
              id={field.name}
              name={field.name}
              type={field.type ?? "text"}
              placeholder={field.placeholder}
              required={field.required}
              className={INPUT}
            />
          )}
          {field.hint && <p className="text-xs text-muted">{field.hint}</p>}
        </div>
      ))}

      {state?.error && (
        <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p className="rounded-md bg-green-50 p-2 text-sm text-green-800">{state.ok}</p>
      )}

      <SubmitButton label={submitLabel} />
    </form>
  );
}
