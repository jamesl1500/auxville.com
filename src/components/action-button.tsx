"use client";

import { useState, useTransition } from "react";
import type { FormState } from "@/lib/types";

/** A button that runs one server action, asking first when `confirm` is set. */
export function ActionButton({
  action,
  label,
  about,
  confirm,
  quiet,
}: {
  action: () => Promise<FormState>;
  label: string;
  /** Who or what the button acts on, for screen readers in a list of the same button. */
  about?: string;
  confirm?: string;
  quiet?: boolean;
}) {
  const [asking, setAsking] = useState(false);
  const [state, setState] = useState<FormState>(null);
  const [pending, start] = useTransition();
  const run = () =>
    start(async () => {
      setState(await action());
      setAsking(false);
    });

  return (
    <div className="flex flex-wrap items-center gap-2">
      {asking && <p className="text-sm font-semibold">{confirm}</p>}
      <button
        type="button"
        disabled={pending}
        aria-label={about && `${label}: ${about}`}
        className={`btn btn-small ${quiet && !asking ? "btn-quiet" : ""}`}
        onClick={confirm && !asking ? () => setAsking(true) : run}
      >
        {asking ? "Yes" : label}
      </button>
      {asking && (
        <button
          type="button"
          disabled={pending}
          className="btn btn-small btn-quiet"
          onClick={() => setAsking(false)}
        >
          No
        </button>
      )}
      {state?.error && (
        <p role="alert" className="text-sm font-semibold">
          {state.error}
        </p>
      )}
    </div>
  );
}
