"use client";
import { m } from "motion/react";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { type FormState, submitHabit } from "@/app/actions";
import { Field, FormError, keepValues, Trap } from "./FormParts";

type Props = { categories: { slug: string; name: string }[]; token: string; today: string };

export function SubmissionForm({ categories, token, today }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitHabit, { status: "idle" });
  const [anonymous, setAnonymous] = useState(true);
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (state.status === "received") done.current?.focus();
    if (state.errors) form.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }, [state]);

  if (state.status === "received") {
    return (
      <div className="border-y border-ink py-12">
        <m.p className="stamp mb-10" initial={{ opacity: 0, scale: 1.35, rotate: -7 }} animate={{ opacity: 1, scale: 1, rotate: -3 }} transition={{ duration: 0.22, ease: "easeIn" }}>RECEIVED<br />{today}</m.p>
        <h2 ref={done} tabIndex={-1} className="text-title outline-none">Observation received.</h2>
        <p className="mt-4 max-w-[48ch] text-lead">Your peculiar habit has entered the review process. It will be assigned an archive number if accepted.</p>
        <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
          <Link href="/index" className="button">Explore the index</Link>
          {/* A full load gives the next form a fresh token. */}
          <a href="/submit" className="link py-2">Document another</a>
        </div>
      </div>
    );
  }

  return (
    <form ref={form} action={action} onSubmit={keepValues(action)} noValidate className="index-card space-y-8 px-5 pb-16 pt-5 [--hole:var(--color-paper)] sm:px-9 sm:pt-7">
      <p aria-hidden className="flex items-baseline justify-between gap-4 border-b border-red pb-4 font-mono text-[1.02rem]"><span>UH-<span className="ml-1 inline-block w-16 border-b border-ink" /></span><span className="meta">{today}</span></p>
      <Field name="title" label="Habit title" hint="A few words, as it might appear in a catalogue. “The favourite spoon”, for example." required max={90} state={state} />
      <Field name="description" label="Habit description" hint="What happens, and when. Small details are the interesting part." required max={900} rows={5} state={state} />
      <Field name="category" label="Classification" required state={state} options={categories.map((c) => ({ value: c.slug, label: c.name }))} />
      <Field name="context" label="Additional context" hint="Anything that would help the reviewer. This is never published." max={1200} rows={3} state={state} />
      <fieldset className="border-t border-stock pt-6">
        <legend className="sr-only">Attribution</legend>
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" name="anonymous" className="checkbox mt-0.5" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
          <span><span className="font-medium">Submit anonymously</span><span className="block text-small text-ink-soft">No name will be stored with your entry.</span></span>
        </label>
        {!anonymous && <div className="mt-6"><Field name="alias" label="Name or pseudonym" hint="Published with the entry if it is accepted." max={60} state={state} /></div>}
      </fieldset>
      <Trap token={token} />
      <FormError state={state} />
      <button type="submit" disabled={pending} className="button max-sm:w-full">{pending ? "Sending" : "Submit for review"}</button>
    </form>
  );
}
