"use client";
import { useId, useRef } from "react";

export function ArchiveSearch({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  return (
    <div role="search" className="relative min-w-0 flex-1">
      <label htmlFor={id} className="sr-only">Search the index</label>
      <svg aria-hidden viewBox="0 0 20 20" className="pointer-events-none absolute left-0 top-1/2 size-5 -translate-y-1/2" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m12.7 12.7 5 5" /></svg>
      <input ref={input} id={id} type="text" inputMode="search" enterKeyHint="search" autoComplete="off" maxLength={120} value={value} placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Escape" && value) { e.preventDefault(); onChange(""); } }}
        className="h-14 w-full border-b border-ink bg-transparent pl-8 pr-16 font-serif text-[1.35rem] placeholder:text-ink-soft focus-visible:border-red focus-visible:outline-none focus-visible:shadow-[0_1px_0_var(--color-red)]" />
      {value && (
        <button type="button" onClick={() => { onChange(""); input.current?.focus(); }} className="absolute right-0 top-1/2 min-h-11 -translate-y-1/2 px-1 text-small hover:text-red">Clear<span className="sr-only"> search</span></button>
      )}
    </div>
  );
}
