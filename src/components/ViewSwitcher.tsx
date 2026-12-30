"use client";
import type { View } from "@/lib/filters";

export function ViewSwitcher({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  return (
    <div role="group" aria-label="View" className="flex items-center text-small">
      {(["list", "cards"] as const).map((v) => (
        <button key={v} type="button" aria-pressed={view === v} onClick={() => onChange(v)}
          className="flex min-h-11 items-center gap-2 border border-l-0 border-sage px-3.5 capitalize transition-colors duration-200 first:border-l hover:text-red aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper">
          <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.2">
            {v === "list" ? <path d="M0 3h3M5 3h11M0 8h3M5 8h11M0 13h3M5 13h11" /> : <path d="M1 5h14v9.5H1zM3 5V2h4.5v3M1 8h14" />}
          </svg><span className="max-md:sr-only">{v}</span>
        </button>
      ))}
    </div>
  );
}
