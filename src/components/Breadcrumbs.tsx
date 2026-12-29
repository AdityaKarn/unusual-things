import Link from "next/link";

export function Breadcrumbs({ trail }: { trail: [string, string?][] }) {
  return (
    <nav aria-label="Breadcrumb" className="pt-2 text-small text-ink-soft">
      <ol className="flex flex-wrap gap-x-2">
        {trail.map(([label, href], i) => (
          <li key={label} className="flex gap-x-2">
            {i > 0 && <span aria-hidden>/</span>}
            {href ? <Link href={href} className="link">{label}</Link> : <span aria-current="page">{label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
