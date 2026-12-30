"use client";
import type { Habit } from "@/lib/archive/types";
import { RandomActions, RandomCard, useRandomHabit } from "./RandomEntry";

export function RandomPage({ initial }: { initial: Habit | null }) {
  const random = useRandomHabit(initial);
  return (
    <div className="wrap grid gap-x-10 gap-y-10 pt-8 md:pt-14 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <h1 className="text-head">Drawn at random</h1>
        <p className="mt-5 max-w-[36ch] text-lead">One entry, pulled from the drawer without looking.</p>
      </div>
      <div className="lg:col-span-7 lg:col-start-6">
        {random.habit ? (
          <><div className="[--hole:var(--color-paper)]"><RandomCard habit={random.habit} /></div><div className="mt-8"><RandomActions {...random} habit={random.habit} /></div></>
        ) : <p className="font-serif text-title">Nothing unusual found here. Yet.</p>}
      </div>
    </div>
  );
}
