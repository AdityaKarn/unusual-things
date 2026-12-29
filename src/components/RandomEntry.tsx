"use client";
import { AnimatePresence, m } from "motion/react";
import Link from "next/link";
import { useRef, useState } from "react";
import type { Habit } from "@/lib/archive/types";

/** Draws real entries at random, avoiding ones already shown in this sitting. */
export function useRandomHabit(initial: Habit | null) {
  const [habit, setHabit] = useState(initial);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const seen = useRef<string[]>(initial ? [initial.id] : []);

  async function draw() {
    setState("loading");
    try {
      const res = await fetch(`/api/random?exclude=${seen.current.join(",")}`);
      if (!res.ok) throw new Error(String(res.status));
      const { habit: next } = (await res.json()) as { habit: Habit | null };
      if (next) {
        // A repeat means every entry has been seen, so the list starts over.
        seen.current = seen.current.includes(next.id) ? [next.id] : [...seen.current, next.id].slice(-60);
        setHabit(next);
      }
      setState("idle");
    } catch {
      setState("error");
    }
  }
  return { habit, state, draw };
}

export function RandomCard({ habit }: { habit: Habit }) {
  return (
    <div className="relative">
      <div aria-hidden className="absolute inset-0 translate-x-2 translate-y-2 rotate-[0.8deg] border border-stock bg-stock" />
      <div aria-hidden className="absolute inset-0 translate-x-1 translate-y-1 -rotate-[0.5deg] border border-stock bg-stock-soft" />
      <div className="relative grid" aria-live="polite">
        <AnimatePresence initial={false}>
          <m.article key={habit.id} className="col-start-1 row-start-1 flex min-h-[21rem] flex-col border border-stock bg-paper p-6 text-ink sm:p-9"
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40, rotate: 1.5 }} transition={{ duration: 0.22 }}>
            <p className="meta flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-red pb-3">
              <span className="text-ink">{habit.archive_number}</span><span>{habit.category_name}</span>
            </p>
            <h2 className="mt-7 text-title">{habit.title}</h2>
            <p className="mt-4 max-w-[52ch] text-body text-ink-soft">{habit.description}</p>
          </m.article>
        </AnimatePresence>
      </div>
    </div>
  );
}

export function RandomActions({ habit, state, draw, dark = false }: ReturnType<typeof useRandomHabit> & { habit: Habit; dark?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
      <button type="button" onClick={draw} disabled={state === "loading"} className={`button ${dark ? "!border-paper !bg-paper !text-ink" : ""}`}>Another one</button>
      <Link href={`/index/${habit.slug}`} className={`link inline-block py-2 ${dark ? "hover:!text-stock" : ""}`}>Read entry</Link>
      <p role="status" className="text-small">{state === "error" && "The drawer is stuck. Please try again."}</p>
    </div>
  );
}

/** Homepage version: a prompt first, then an entry on request. */
export function RandomDiscovery() {
  const random = useRandomHabit(null);
  return (
    <section aria-labelledby="random-heading" className="mt-24 bg-ink text-paper lg:mt-32">
      <div className="wrap grid items-center gap-12 py-16 md:min-h-[34rem] md:grid-cols-12 lg:py-20">
        <div className={random.habit ? "md:col-span-5" : "md:col-span-9"}>
          <h2 id="random-heading" className="text-head italic">I wonder if anyone else does this.</h2>
          <div className="mt-9">
            {random.habit ? <RandomActions {...random} habit={random.habit} dark /> : (
              <>
                <button type="button" onClick={random.draw} disabled={random.state === "loading"} className="button !border-paper !bg-paper !text-ink">
                  Show me something unusual <span aria-hidden className="arrow arrow-up">↗</span>
                </button>
                <p role="status" className="mt-4 text-small">{random.state === "error" && "The drawer is stuck. Please try again."}</p>
              </>
            )}
          </div>
        </div>
        {random.habit && (
          <m.div className="md:col-span-7 lg:col-span-6 lg:col-start-7" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
            <RandomCard habit={random.habit} />
          </m.div>
        )}
      </div>
    </section>
  );
}
