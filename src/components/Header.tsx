"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Logo } from "./Logo";
import { useCloseWhenWide } from "./useWide";

const NAV = [["/index", "Index"], ["/classifications", "Classifications"], ["/random", "Random"], ["/about", "About"]] as const;
const MORE = [["/familiarity", "The Familiarity Test"], ["/observatory", "The Observatory"]] as const;

export function Header() {
  // The archive is served from /archive internally; treat both names as the same place.
  const path = usePathname().replace(/^\/archive/, "/index");
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === path;
  const dialog = useRef<HTMLDialogElement>(null);
  const here = (href: string) => (path === href ? "page" : path.startsWith(`${href}/`) ? "true" : undefined);

  useCloseWhenWide(useCallback(() => setOpenAt(null), []));
  useEffect(() => {
    const d = dialog.current;
    if (open && !d?.open) d?.showModal();
    if (!open && d?.open) d.close();
  }, [open]);

  return (
    <header className="wrap relative flex items-center justify-between gap-6 py-6 lg:py-8">
      <Link href="/" aria-label="The Index of Unusual Habits, home"><Logo /></Link>
      <nav aria-label="Main" className="hidden items-center gap-9 text-[0.95rem] md:flex">
        {NAV.map(([href, label]) => <Link key={href} href={href} aria-current={here(href)} className="nav-link">{label}</Link>)}
        <Link href="/submit" aria-current={here("/submit")} className="button button-quiet button-small">Submit an observation</Link>
      </nav>
      <button type="button" className="-mr-3 min-h-11 px-3 text-[0.95rem] font-medium md:hidden" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpenAt(path)}>
        Menu
      </button>

      <dialog ref={dialog} aria-label="Menu" onClose={() => setOpenAt(null)} className="m-0 h-dvh max-h-none w-full max-w-none bg-paper md:hidden">
        <div className="wrap flex h-full flex-col py-6">
          <div className="flex items-center justify-between">
            <Logo />
            <button type="button" className="-mr-3 min-h-11 px-3 text-[0.95rem] font-medium" onClick={() => setOpenAt(null)}>Close</button>
          </div>
          <nav aria-label="Mobile" className="mt-10 flex flex-1 flex-col" onClick={(e) => (e.target as HTMLElement).closest("a") && setOpenAt(null)}>
            {NAV.map(([href, label]) => (
              <Link key={href} href={href} aria-current={here(href)} className="border-t border-stock py-4 font-serif text-title aria-[current]:text-red">{label}</Link>
            ))}
            <div className="flex flex-col border-t border-stock pt-5">
              {MORE.map(([href, label]) => <Link key={href} href={href} aria-current={here(href)} className="py-2.5 text-body aria-[current]:text-red">{label}</Link>)}
            </div>
            <Link href="/submit" className="button mt-auto w-full">Submit an observation</Link>
          </nav>
        </div>
      </dialog>
    </header>
  );
}
