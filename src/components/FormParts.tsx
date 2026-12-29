"use client";
import { startTransition, type SubmitEvent, useId, useState } from "react";
import type { FormState } from "@/app/actions";

/**
 * React clears a form after its action runs, which would throw away what someone typed when
 * something needs correcting. Sending it ourselves keeps it. Without JavaScript the plain
 * action still works and the server returns the values.
 */
export const keepValues = (action: (f: FormData) => void) => (e: SubmitEvent<HTMLFormElement>) => {
  e.preventDefault();
  const data = new FormData(e.currentTarget, e.nativeEvent.submitter);
  startTransition(() => action(data));
};

type FieldProps = {
  name: string; label: string; hint?: string; state: FormState; required?: boolean; max?: number; rows?: number; placeholder?: string;
  options?: { value: string; label: string }[]; autoComplete?: string;
};

/** Label, control, hint and error, wired together for assistive technology. */
export function Field({ name, label, hint, state, required, max, rows, options, placeholder, autoComplete = "off" }: FieldProps) {
  const id = useId();
  const error = state.errors?.[name];
  const value = state.values?.[name] ?? "";
  const [length, setLength] = useState(value.length);
  const common = {
    id, name, required, className: "field mt-2", defaultValue: value,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined,
  };
  const count = { maxLength: max, placeholder, autoComplete, onChange: (e: { target: { value: string } }) => setLength(e.target.value.length) };
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="font-medium">{label}{!required && <span className="font-normal text-ink-soft"> (optional)</span>}</label>
        {max && length > max * 0.8 && <span className="meta">{max - length} left</span>}
      </div>
      {hint && <p id={`${id}-hint`} className="mt-0.5 text-small text-ink-soft">{hint}</p>}
      {options
        ? <select key={value} {...common}><option value="" disabled>Choose one</option>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        : rows ? <textarea rows={rows} {...common} {...count} /> : <input type="text" {...common} {...count} />}
      {error && <p id={`${id}-error`} className="mt-1.5 text-small text-red">{error}</p>}
    </div>
  );
}

/** Invisible to people. Filled in only by automated senders. */
export function Trap({ token }: { token: string }) {
  return (
    <>
      <input type="hidden" name="token" value={token} />
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>Leave this empty <input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
    </>
  );
}

export function FormError({ state }: { state: FormState }) {
  return <p role="alert" className={state.message ? "border-l-2 border-red pl-3 text-small" : "sr-only"}>{state.message}</p>;
}
