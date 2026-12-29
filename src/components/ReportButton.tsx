"use client";
import { useActionState, useRef } from "react";
import { type FormState, submitReport } from "@/app/actions";
import { Field, FormError, keepValues, Trap } from "./FormParts";

export function ReportButton({ habitId = "", noteId = "", token, label }: { habitId?: string; noteId?: string; token: string; label: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState<FormState, FormData>(submitReport, { status: "idle" });
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => ref.current?.showModal()} className="nav-link text-small text-ink-soft">{label}</button>
      <dialog ref={ref} aria-label={label} onClick={(e) => e.target === e.currentTarget && ref.current?.close()} className="m-auto w-[min(32rem,calc(100%-2rem))] border border-ink bg-paper">
        <div className="p-6 sm:p-8">
          {state.status === "received" ? (
            <div role="status">
              <h2 className="text-title">Report received.</h2>
              <p className="mt-3">Someone will look at it. Thank you for keeping the archive in order.</p>
              <button type="button" className="button mt-6" onClick={() => ref.current?.close()}>Close</button>
            </div>
          ) : (
            <form action={action} onSubmit={keepValues(action)} noValidate className="relative space-y-5">
              <h2 className="text-title">{label}</h2>
              <Field name="reason" label="What is wrong?" hint="It names someone, it is unkind, it does not belong here." required max={500} rows={3} state={state} />
              <input type="hidden" name="habit" value={habitId} />
              <input type="hidden" name="note" value={noteId} />
              <Trap token={token} />
              <FormError state={state} />
              <div className="flex flex-wrap items-center gap-6">
                <button type="submit" disabled={pending} className="button">{pending ? "Sending" : "Send report"}</button>
                <button type="button" className="link min-h-11" onClick={() => ref.current?.close()}>Cancel</button>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
