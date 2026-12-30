"use client";
import { AnimatePresence, m } from "motion/react";
import { useState } from "react";

function sentence(on: boolean, n: number) {
  if (on) return n <= 1 ? "You are the first to admit it." : n === 2 ? "You and one other person do this." : `You and ${n - 1} others do this.`;
  return n === 0 ? "Nobody has admitted to this yet." : n === 1 ? "One person does this too." : `${n} people do this too.`;
}

export function AcknowledgementButton({ habitId, initialCount, initialOn }: { habitId: string; initialCount: number; initialOn: boolean }) {
  const [{ on, count }, set] = useState({ on: initialOn, count: initialCount });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    // Ignored rather than disabled while saving, so keyboard focus stays on the button.
    if (busy) return;
    const before = { on, count };
    setBusy(true);
    setError("");
    set({ on: !on, count: Math.max(0, count + (on ? -1 : 1)) });
    try {
      const res = await fetch(`/api/habits/${habitId}/acknowledgement`, { method: on ? "DELETE" : "PUT" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      set({ on: body.acknowledged, count: body.count });
    } catch (e) {
      set(before);
      setError(e instanceof Error && e.message === "rate_limited" ? "That is a lot of admissions for one hour. Please come back later." : "That could not be recorded. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="ack" className="relative border-y border-ink py-7">
      <h2 id="ack" className="font-mono text-meta tracking-normal">DO YOU DO THIS TOO?</h2>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-4">
        <button type="button" onClick={toggle} aria-busy={busy} aria-pressed={on}
          className={`button min-w-44 ${on ? "!border-red !bg-red" : "button-quiet"}`}>
          {on && <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m2.5 8.5 3.5 3.5 7.5-8" /></svg>}
          I do this too.
        </button>
        <p className="flex items-center gap-3">
          <span className="relative inline-grid min-w-[1ch] overflow-hidden font-serif text-title tabular-nums" aria-hidden>
            <AnimatePresence initial={false}>
              <m.span key={count} className="col-start-1 row-start-1" initial={{ y: "70%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-70%", opacity: 0 }}>{count}</m.span>
            </AnimatePresence>
          </span>
          <span role="status" className="text-small text-ink-soft">{sentence(on, count)}</span>
        </p>
      </div>
      <AnimatePresence initial={false}>
        {on && (
          <m.p aria-hidden className="stamp pointer-events-none absolute right-2 top-5 max-sm:hidden" initial={{ opacity: 0, scale: 1.35, rotate: -8 }} animate={{ opacity: 1, scale: 1, rotate: -4 }} exit={{ opacity: 0 }} transition={{ duration: 0.18, ease: "easeIn" }}>SO DO I</m.p>
        )}
      </AnimatePresence>
      {on && <p className="mt-3 text-small text-ink-soft">Press again to take it back.</p>}
      {error && <p role="alert" className="mt-3 text-small text-red">{error}</p>}
    </section>
  );
}
