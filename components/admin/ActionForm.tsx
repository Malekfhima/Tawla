"use client";

import { useActionState } from "react";
import type { ActionResult } from "@/lib/action-result";

interface ActionFormProps {
  action: (state: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  children?: React.ReactNode;
  submitLabel: string;
  successMessage?: string;
  className?: string;
  submitClassName?: string;
  confirmMessage?: string;
}

const DEFAULT_SUBMIT =
  "rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50";

export function ActionForm({
  action,
  children,
  submitLabel,
  successMessage = "Enregistré.",
  className,
  submitClassName = DEFAULT_SUBMIT,
  confirmMessage,
}: ActionFormProps) {
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(event) => {
        if (confirmMessage && !window.confirm(confirmMessage)) {
          event.preventDefault();
        }
      }}
    >
      {children}
      {state && !state.ok && (
        <p role="alert" className="mt-2 rounded-md bg-red-50 px-2 py-1.5 text-xs text-red-800">
          {state.message}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="mt-2 rounded-md bg-emerald-50 px-2 py-1.5 text-xs text-emerald-800">
          {successMessage}
        </p>
      )}
      <button type="submit" disabled={pending} className={submitClassName}>
        {pending ? "…" : submitLabel}
      </button>
    </form>
  );
}
