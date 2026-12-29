const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const formatDate = (iso: string) => day.format(new Date(iso));

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-GB")} ${n === 1 ? one : many}`;

/** "The favourite spoon" becomes "Favourite spoon, the", as at the back of a book. */
export function indexHeading(title: string) {
  const m = /^(the|a|an)\s+(.+)$/i.exec(title);
  if (!m) return title;
  return `${m[2][0].toUpperCase()}${m[2].slice(1)}, ${m[1].toLowerCase()}`;
}

export function clip(text: string, max: number) {
  if (text.length <= max) return text;
  return `${text.slice(0, text.lastIndexOf(" ", max)).replace(/[\s,.;:]+$/, "")}…`;
}
