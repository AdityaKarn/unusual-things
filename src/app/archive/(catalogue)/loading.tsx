export default function Loading() {
  return (
    <div className="wrap" role="status">
      <p className="pt-8 font-serif text-display md:pt-14">The Index</p>
      <p className="meta mt-8">Opening the drawers</p>
      <div aria-hidden className="mt-10 animate-pulse">
        {Array.from({ length: 8 }, (_, i) => <div key={i} className="flex gap-6 border-t border-stock py-6"><div className="h-4 w-16 bg-stock" /><div className="h-4 bg-stock" style={{ width: `${28 + ((i * 17) % 40)}%` }} /></div>)}
      </div>
    </div>
  );
}
