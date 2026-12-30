"use client";
import { AnimatePresence, m } from "motion/react";
import Link from "next/link";
import { useRef, useState } from "react";
import type { Habit } from "@/lib/archive/types";
import { formatDate, indexHeading } from "@/lib/format";
import { tabOffset } from "./ArchiveCard";
import { ArchiveNumber } from "./ArchiveNumber";
import { ClassMark } from "./ClassMark";

/** Draws real entries at random, avoiding ones already shown in this sitting. */
export function useRandomHabit(initial: Habit | null) {
  const [habit, setHabit] = useState(initial);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const seen = useRef<string[]>(initial ? [initial.id] : []);

  /** Takes a particular card out of the drawer. */
  function pick(next: Habit) {
    seen.current = [...seen.current.filter((id) => id !== next.id), next.id].slice(-60);
    setState("idle");
    setHabit(next);
  }

  async function draw() {
    if (state === "loading") return;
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
  return { habit, state, draw, pick };
}

export function RandomCard({ habit }: { habit: Habit }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)]" aria-live="polite">
      <AnimatePresence initial={false}>
        <m.article key={habit.id} className="relative col-start-1 row-start-1 flex min-h-[23rem] flex-col pt-9 text-ink"
          initial={{ opacity: 0, y: -56 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 28 }} transition={{ duration: 0.24, ease: "easeOut" }}>
          <span aria-hidden className="absolute top-0 z-10 flex h-[calc(2.25rem+1px)] w-20 items-center justify-center gap-2 border border-b-0 border-sage/60 bg-paper font-mono text-meta" style={{ left: tabOffset(habit.category_code) }}>
            <ClassMark code={habit.category_code} className="size-4" />{habit.category_code}
          </span>
          <div className="index-card flex flex-1 flex-col px-6 pb-14 pt-5 sm:px-9 sm:pt-6">
            <p className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <ArchiveNumber value={habit.archive_number} size="large" />
              <span className="text-small text-ink-soft">{habit.category_name}</span>
            </p>
            <h2 className="mt-4 border-b border-red pb-3 text-title">{habit.title}</h2>
            <p className="ruled flex-1 font-mono text-[0.88rem] [--line:1.85rem]">{habit.description}</p>
            <p className="meta mt-4 flex justify-between gap-4"><span>{habit.is_curated ? "Curated" : "Contributed"}</span><time dateTime={habit.approved_at}>{formatDate(habit.approved_at)}</time></p>
          </div>
        </m.article>
      </AnimatePresence>
    </div>
  );
}

export function RandomActions({ habit, state, draw, dark = false }: Pick<ReturnType<typeof useRandomHabit>, "state" | "draw"> & { habit: Habit; dark?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
      <button type="button" onClick={draw} aria-busy={state === "loading"} className={`button ${dark ? "!border-paper !bg-paper !text-ink" : ""}`}>Another one</button>
      <Link href={`/index/${habit.slug}`} className={`link inline-block py-2 ${dark ? "hover:!text-stock" : ""}`}>Read entry</Link>
      <p role="status" className="text-small">{state === "error" && "The drawer is stuck. Please try again."}</p>
    </div>
  );
}

/** Homepage version: an open drawer. Pull a card out by its edge, or have one drawn for you. */
export function RandomDiscovery({ sample }: { sample: Habit[] }) {
  const random = useRandomHabit(null);
  const start = useRef<HTMLDivElement>(null);
  const edges = sample.filter((h) => h.id !== random.habit?.id).slice(0, 8);

  // The control that was pressed leaves the page, so hand focus to the one that takes over.
  const refocus = () => requestAnimationFrame(() => start.current?.querySelector("button")?.focus({ preventScroll: true }));
  async function first() {
    await random.draw();
    refocus();
  }

  return (
    <section aria-labelledby="random-heading" className="mt-24 overflow-hidden bg-ink text-paper lg:mt-32">
      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-12 pt-16 md:grid-cols-12 lg:pt-20">
        <div className="md:sticky md:top-6 md:col-span-5 md:self-start md:pb-20">
          <h2 id="random-heading" className="text-head italic">I wonder if anyone else does this.</h2>
          <p className="mt-6 max-w-[34ch] text-lead">The drawer is open. Pull out any card by its edge, or have one chosen for you.</p>
          <div ref={start} className="mt-8">
            {random.habit ? <RandomActions {...random} habit={random.habit} dark /> : (
              <>
                <button type="button" onClick={first} aria-busy={random.state === "loading"} className="button !border-paper !bg-paper !text-ink">
                  Show me something unusual <span aria-hidden className="arrow arrow-up">↗</span>
                </button>
                <p role="status" className="mt-4 text-small">{random.state === "error" && "The drawer is stuck. Please try again."}</p>
              </>
            )}
          </div>
        </div>
        <div className="flex flex-col md:col-span-7 lg:col-span-6 lg:col-start-7">
          <ul aria-label="Cards in the drawer">
            {edges.map((h, i) => (
              <li key={h.id} className={i < 3 ? "max-md:hidden" : ""} style={{ marginInline: `${(edges.length - i) * 0.4}rem` }}>
                <button type="button" onClick={() => { random.pick(h); refocus(); }} className="group/e flex min-h-11 w-full items-center gap-4 border border-b-0 border-sage/60 bg-paper px-4 text-left text-ink transition-[translate,color] duration-200 hover:-translate-y-1.5 hover:text-red focus-visible:relative focus-visible:-translate-y-1.5">
                  <ArchiveNumber value={h.archive_number} />
                  <span className="min-w-0 flex-1 truncate font-serif text-[1.08rem]">{indexHeading(h.title)}</span>
                  <ClassMark code={h.category_code} />
                </button>
              </li>
            ))}
          </ul>
          <div className="relative [--hole:var(--color-ink)]">
            {random.habit ? <div className="pb-14"><span aria-hidden className="absolute inset-x-0 top-0 h-10 border border-b-0 border-sage/60 bg-stock" /><RandomCard habit={random.habit} /></div> : (
              <div aria-hidden className="flex min-h-56 flex-col items-center gap-7 border border-b-0 border-sage/60 bg-stock px-6 pt-9 text-ink md:min-h-72">
                <span className="border border-ink bg-paper px-7 py-3 text-center font-serif text-entry">Unusual habits</span>
                <span className="h-5 w-28 rounded-b-full border-2 border-t-0 border-ink" />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
