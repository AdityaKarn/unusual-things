"use client";
import { m } from "motion/react";
import { useActionState } from "react";
import { type FormState, submitFieldNote } from "@/app/actions";
import { Field, FormError, keepValues, Trap } from "./FormParts";

export function FieldNoteForm({ habitId, token }: { habitId: string; token: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitFieldNote, { status: "idle" });
  if (state.status === "received") {
    return (
      <div role="status" className="mt-10 border-t border-stock pt-8">
        <m.p className="stamp mb-6" initial={{ opacity: 0, scale: 1.3, rotate: -6 }} animate={{ opacity: 1, scale: 1, rotate: -2 }} transition={{ duration: 0.2, ease: "easeIn" }}>NOTE RECEIVED</m.p>
        <p className="max-w-[48ch]">Thank you. Your note will appear here once it has been read and approved.</p>
      </div>
    );
  }
  return (
    <form action={action} onSubmit={keepValues(action)} noValidate className="relative mt-10 space-y-6 border-t border-stock pt-8">
      <h3 className="text-entry">Have something to add? We are listening.</h3>
      <Field name="content" label="Field note" hint="Notes are read before they are published." required max={600} rows={3} state={state} />
      <Field name="alias" label="Pseudonym" hint="Leave empty to stay anonymous." max={60} state={state} />
      <input type="hidden" name="habit" value={habitId} />
      <Trap token={token} />
      <FormError state={state} />
      <button type="submit" disabled={pending} className="button button-quiet max-sm:w-full">{pending ? "Sending" : "Add a field note"}</button>
    </form>
  );
}
