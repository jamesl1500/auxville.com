"use client";

import { startTransition, useActionState } from "react";
import type { FormState } from "@/lib/types";

export function Message({ state }: { state: FormState }) {
  if (state?.error) {
    return (
      <p role="alert" className="rounded-md bg-[#ffe3ea] px-3 py-2 font-semibold text-[#8d0230]">
        {state.error}
      </p>
    );
  }
  return (
    <p
      role="status"
      className={
        state?.notice ? "rounded-md bg-[#d8f5e6] px-3 py-2 font-semibold text-[#0b4f35]" : ""
      }
    >
      {state?.notice}
    </p>
  );
}

/** A form that keeps what was typed when the server sends back an error. */
export function ActionForm({
  action,
  children,
  submit,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  children: React.ReactNode;
  submit: string;
}) {
  const [state, run, pending] = useActionState(action, null);
  return (
    <form
      onSubmit={(event) => {
        // React clears a form after its action runs, so submit by hand to keep the fields.
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        startTransition(() => run(form));
      }}
      className="space-y-4"
    >
      {children}
      <Message state={state} />
      <button type="submit" disabled={pending} className="btn w-full">
        {pending ? "One second…" : submit}
      </button>
    </form>
  );
}

export function Field({
  label,
  hint,
  area,
  ...props
}: { label: string; hint?: string; area?: boolean } & React.ComponentProps<"input"> &
  Pick<React.ComponentProps<"textarea">, "rows">) {
  const id = `field-${props.name}`;
  const shared = { id, className: "field", "aria-describedby": hint ? `${id}-hint` : undefined };
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {area ? (
        <textarea {...(props as React.ComponentProps<"textarea">)} {...shared} />
      ) : (
        <input {...props} {...shared} />
      )}
      {hint && (
        <p id={`${id}-hint`} className="hint">
          {hint}
        </p>
      )}
    </div>
  );
}
