import Link from "next/link";
import { ClassMark } from "./ClassMark";

type Props = { code: string; name: string; slug?: string; className?: string };

/** Symbol and name of a classification. Links to it when a slug is given. */
export function ClassificationLabel({ code, name, slug, className = "" }: Props) {
  const inner = <><ClassMark code={code} className="size-[1.15rem]" /><span>{name}</span></>;
  const style = `inline-flex items-center gap-2 text-small leading-snug ${className}`;
  return slug
    ? <Link href={`/classifications/${slug}`} className={`${style} transition-colors duration-200 hover:text-red`}>{inner}</Link>
    : <span className={style}>{inner}</span>;
}
