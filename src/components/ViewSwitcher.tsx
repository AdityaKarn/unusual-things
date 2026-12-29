"use client";
import type { View } from "@/lib/filters";

export function ViewSwitcher({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  return (
    <div role="group" aria-label="View" className="flex items-center text-small">
      {(["list", "cards"] as const).map((v) => (
        <button key={v} type="button" aria-pressed={view === v} onClick={() => onChange(v)}
          className="flex min-h-11 items-center gap-2 border border-l-0 border-sage px-3.5 capitalize transition-colors duration-200 first:border-l hover:text-red aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper">
          <svg aria-hidden viewBox="0 0 14 14" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.2">
            {v === "list" ? <path d="M0 2.5h14M0 7h14M0 11.5h14" /> : <path d="M1 1h5v5H1zM8 1h5v5H8zM1 8h5v5H1zM8 8h5v5H8z" />}
          </svg><span className="max-md:sr-only">{v}</span>
        </button>
      ))}
    </div>
  );
}
