import Link from "next/link";
import { Logo } from "./Logo";

const LINKS = [
  [["/index", "The index"], ["/classifications", "Classifications"], ["/random", "A random entry"]],
  [["/familiarity", "The Familiarity Test"], ["/observatory", "The Observatory"]],
  [["/about", "About"], ["/submit", "Submit an observation"]],
];

export function Footer() {
  return (
    <footer className="wrap mt-24 pb-8 lg:mt-36">
      <div className="grid gap-10 border-t border-ink pt-8 md:grid-cols-12">
        <div className="md:col-span-5">
          <Logo />
          <p className="mt-5 max-w-[26ch] font-serif text-lead italic">A collective study of everyday human behaviour.</p>
        </div>
        <nav aria-label="Footer" className="grid gap-x-8 gap-y-6 text-small max-sm:grid-cols-2 sm:grid-cols-3 md:col-span-7">
          {LINKS.map((group, i) => (
            <ul key={i} className="space-y-1">
              {group.map(([href, label]) => <li key={href}><Link href={href} className="nav-link inline-block">{label}</Link></li>)}
            </ul>
          ))}
        </nav>
      </div>
      <p className="mt-14 text-small text-ink-soft">An independent internet experiment by etc. etc. studio.</p>
    </footer>
  );
}
