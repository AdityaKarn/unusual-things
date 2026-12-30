/** Every section opens the same way: an ink rule, a title, and something useful on the right. */
export function SectionHead({ id, title, children }: { id: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 border-t border-ink pt-5">
      <h2 id={id} className="text-title">{title}</h2>
      {children && <div className="text-small">{children}</div>}
    </div>
  );
}
