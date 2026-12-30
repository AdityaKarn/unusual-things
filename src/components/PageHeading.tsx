export function PageHeading({ title, children, aside, stamp }: { title: string; stamp?: React.ReactNode; children?: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="grid items-end gap-x-10 gap-y-5 pb-10 pt-8 md:pb-14 md:pt-14 lg:grid-cols-12">
      <h1 className="text-display lg:col-span-7">{title}</h1>
      <div className="lg:col-span-5 lg:pb-2">
        {stamp && <p className="mb-8 ml-2 max-lg:hidden">{stamp}</p>}
        {children && <div className="max-w-[44ch] text-lead">{children}</div>}
        {aside && <p className="meta mt-3">{aside}</p>}
      </div>
    </div>
  );
}
