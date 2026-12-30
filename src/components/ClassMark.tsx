/** One small line symbol for each classification, drawn on a 24-unit grid. */
const MARKS: Record<string, React.ReactNode> = {
  // A room with its door open.
  DR: <path d="M6 20H4V4h16v16h-6M6 20v-8a8 8 0 0 1 8 8" />,
  // Two people, overlapping slightly.
  SP: <><circle cx="8.8" cy="12" r="5.8" /><circle cx="15.2" cy="12" r="5.8" /></>,
  // Somebody alone on a stage.
  PP: <><circle cx="12" cy="9" r="4.5" /><path d="M2.5 19.5h19M7.5 16.5h9" /></>,
  // A thing, tied to its owner.
  OA: <><circle cx="8" cy="16" r="4.5" /><path d="m11.2 12.8 4-4M14 3.5h6.5V10H14z" /></>,
  // Checked, then checked again.
  UP: <path d="m2.5 12.5 4 4L15 7M10.5 15l1.5 1.5L21.5 7" />,
  SR: <path d="M3 7q4.5-4 9 0t9 0M3 12.5q4.5-4 9 0t9 0M3 18q4.5-4 9 0t9 0" />,
  TB: <><circle cx="12" cy="12" r="8.5" /><path d="M12 6.5V12l4 2.5" /></>,
  DP: <path d="M7 3h10v18H7zM10.5 18h3" />,
  // Not the first one, and not the second.
  XP: <path d="M4 8v11M9.3 8v11M14.7 4v11M20 8v11" />,
  // Hopscotch.
  CR: <path d="M9 15.5h6v6H9zM6 9.5h12v6H6zM12 9.5v6M9 3.5h6v6H9z" />,
};

export function ClassMark({ code, className = "size-5" }: { code: string; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">
      {MARKS[code] ?? <circle cx="12" cy="12" r="8" />}
    </svg>
  );
}
