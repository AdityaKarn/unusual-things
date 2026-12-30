import { ClassMark } from "./ClassMark";

/** The classification, as it would be stamped on the record. One per page at most. */
export function ClassStamp({ code, name, className = "" }: { code: string; name: string; className?: string }) {
  return (
    <span aria-hidden className={`stamp inline-flex -rotate-3 items-center gap-3 !py-2 text-left ${className}`}>
      <ClassMark code={code} className="size-7" />
      <span className="max-w-[9.5rem] text-[0.72rem] uppercase leading-[1.3] tracking-[0.04em]">{name}</span>
    </span>
  );
}
