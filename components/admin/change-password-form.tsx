"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { changePasswordAction, type ActionState } from "@/app/admin/actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
    >
      {pending ? "Сохраняем…" : "Сохранить пароль"}
    </button>
  );
}

const FIELDS = [
  { name: "currentPassword", label: "Текущий пароль", autoComplete: "current-password" },
  { name: "newPassword", label: "Новый пароль", autoComplete: "new-password" },
  { name: "confirmPassword", label: "Повторите новый пароль", autoComplete: "new-password" },
];

export function ChangePasswordForm({ next }: { next?: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(
    changePasswordAction,
    undefined,
  );

  return (
    <form
      action={formAction}
      className="space-y-3 rounded-lg border border-border-subtle bg-surface p-5"
    >
      <input type="hidden" name="next" value={next ?? "/admin"} />
      {FIELDS.map((field) => (
        <div key={field.name} className="space-y-1">
          <label htmlFor={field.name} className="block text-sm font-medium">
            {field.label}
          </label>
          <input
            id={field.name}
            name={field.name}
            type="password"
            autoComplete={field.autoComplete}
            required
            className="w-full rounded-md border border-border-subtle bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent"
          />
        </div>
      ))}

      <p className="text-xs text-muted">Не короче 10 символов.</p>

      {state?.error && (
        <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <SubmitButton />
    </form>
  );
}
