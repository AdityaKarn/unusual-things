"use client";
import { AnimatePresence, m } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Habit } from "@/lib/archive/types";
import { ArchiveList } from "./ArchiveList";

function verdict(n: number, of: number) {
  if (n === 0) return "Either you are entirely ordinary or you are not telling us something.";
  if (n === of) return "All of them. The archive would like to thank you personally.";
  if (n / of < 0.34) return "A modest collection, but these are yours, and other people have them too.";
  if (n / of < 0.67) return "A respectable number. You are in good and slightly peculiar company.";
  return "You may recognise the archive as a sort of family album.";
}

export function FamiliarityTest({ habits }: { habits: Habit[] }) {
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [saved, setSaved] = useState<"no" | "saving" | "yes" | "error">("no");
  const result = useRef<HTMLHeadingElement>(null);
  const n = answers.length;
  const habit = habits[n];
  const mine = habits.filter((_, i) => answers[i]);
  const finished = habits.length > 0 && n >= habits.length;

  useEffect(() => { if (finished) result.current?.focus(); }, [finished]);

  async function record() {
    setSaved("saving");
    try {
      for (const h of mine) {
        const res = await fetch(`/api/habits/${h.id}/acknowledgement`, { method: "PUT" });
        if (!res.ok) throw new Error(String(res.status));
      }
      setSaved("yes");
    } catch { setSaved("error"); }
  }

  if (!habits.length) return <div className="wrap pt-14"><h1 className="text-head">The Familiarity Test</h1><p className="mt-6 text-lead">The archive is empty, so there is nothing to recognise. Yet.</p></div>;

  if (finished) {
    return (
      <div className="wrap pt-8 md:pt-14">
        <h1 ref={result} tabIndex={-1} className="max-w-[18ch] text-display outline-none">You recognised {mine.length} of {habits.length}.</h1>
        <p className="mt-6 max-w-[46ch] text-lead">{verdict(mine.length, habits.length)}</p>
        <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
          {mine.length > 0 && saved !== "yes" && <button type="button" className="button" disabled={saved === "saving"} onClick={record}>{saved === "saving" ? "Recording" : "Record these in the archive"}</button>}
          {/* A full load draws twelve new entries. */}
          <a href="/familiarity" className="link py-2">Try twelve more</a>
          <p role="status" className="text-small">{saved === "yes" ? "Recorded. Each entry now counts you." : saved === "error" ? "Not everything was recorded. Please try again." : ""}</p>
        </div>
        {mine.length > 0 && saved !== "yes" && <p className="mt-4 max-w-[52ch] text-small text-ink-soft">This adds your “I do this too.” to each entry below, without your name. Nothing is recorded unless you press it.</p>}
        {mine.length > 0 && <div className="mt-14"><h2 className="mb-6 text-title">Yours, apparently</h2><ArchiveList habits={mine} /></div>}
      </div>
    );
  }

  return (
    <div className="wrap grid gap-x-10 gap-y-10 pt-8 md:pt-14 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <h1 className="text-head">The Familiarity Test</h1>
        <p className="mt-5 max-w-[36ch] text-lead">Twelve habits from the archive. Say which ones are yours. There are no types, scores or star signs.</p>
      </div>
      <div className="lg:col-span-7 lg:col-start-6">
        <p className="meta mb-5" role="status">{n + 1} of {habits.length}</p>
        <div className="grid border-t border-ink pt-8 sm:min-h-[19rem]" aria-live="polite">
          <AnimatePresence initial={false}>
            <m.div key={habit.id} className="col-start-1 row-start-1" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.18 }}>
              <h2 className="text-head">{habit.title}</h2>
              <p className="mt-5 max-w-[50ch] text-lead text-ink-soft">{habit.description}</p>
            </m.div>
          </AnimatePresence>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:flex">
          <button type="button" className="button sm:min-w-40" onClick={() => setAnswers([...answers, true])}>I do this</button>
          <button type="button" className="button button-quiet sm:min-w-40" onClick={() => setAnswers([...answers, false])}>Not me</button>
          {n > 0 && <button type="button" className="link min-h-11 text-small max-sm:col-span-2 sm:ml-4" onClick={() => setAnswers(answers.slice(0, -1))}>Go back one</button>}
        </div>
      </div>
    </div>
  );
}
