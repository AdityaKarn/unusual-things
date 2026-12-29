import Link from "next/link";

type Props = { code: string; name: string; slug?: string; className?: string };

/** Code and name of a classification. Links to it when a slug is given. */
export function ClassificationLabel({ code, name, slug, className = "" }: Props) {
  const inner = (<><abbr title={name} className="mr-2 text-ink no-underline" aria-hidden>{code}</abbr>{name}</>);
  return slug
    ? <Link href={`/classifications/${slug}`} className={`meta hover:text-red ${className}`}>{inner}</Link>
    : <span className={`meta ${className}`}>{inner}</span>;
}
