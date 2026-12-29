import Link from "next/link";
export const metadata = { title: "Not on record" };
export default function NotFound() {
  return (
    <div className="wrap pt-10 md:pt-20">
      <h1 className="max-w-[14ch] text-display">Nothing unusual found here. Yet.</h1>
      <p className="mt-7 max-w-[44ch] text-lead">This page is not in the archive. It may have been withdrawn, or it may never have been written down.</p>
      <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4"><Link href="/index" className="button">Explore the index</Link><Link href="/random" className="link py-2">Draw a random entry</Link></div>
    </div>
  );
}
