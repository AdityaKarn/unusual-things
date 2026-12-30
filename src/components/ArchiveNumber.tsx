const SIZES = { small: "text-[0.82rem]", body: "text-[1.02rem]", large: "text-[clamp(1.35rem,1.2rem+0.7vw,1.75rem)]" };

/** UH-0001, with the part that matters given the weight. */
export function ArchiveNumber({ value, size = "small", className = "" }: { value: string; size?: keyof typeof SIZES; className?: string }) {
  const [prefix, digits] = value.split("-");
  return (
    <span className={`whitespace-nowrap font-mono tabular-nums ${SIZES[size]} ${className}`}>
      <span className="text-[0.78em] opacity-70">{prefix}-</span><span className="font-medium">{digits}</span>
    </span>
  );
}
