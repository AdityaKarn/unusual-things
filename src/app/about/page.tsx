import type { Metadata } from "next";
import Link from "next/link";
import { getOverview } from "@/lib/archive";
import { plural } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "About",
  description: "What the Index of Unusual Habits is, why it exists and how entries are reviewed.",
  alternates: { canonical: "/about" },
};

function Part({ title, note, children }: { title: string; note?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-4 border-t border-stock py-10 lg:grid-cols-12">
      <h2 className="text-title lg:col-span-4">{title}</h2>
      <div className="max-w-[62ch] space-y-4 text-lead lg:col-span-5">{children}</div>
      {note && <p className="marginal max-w-[32ch] self-start border-l border-red pl-4 lg:col-span-3">{note}</p>}
    </section>
  );
}

export default async function About() {
  const o = await getOverview();
  return (
    <div className="wrap">
      <div className="pb-14 pt-8 md:pt-14 lg:pb-20"><h1 className="max-w-[16ch] text-display">A record of things nobody mentions.</h1></div>
      <Part title="What this is" note="A spoon can be a favourite. There is documentation.">
        <p>The Index of Unusual Habits is a catalogue of small human behaviours: the things people repeat, avoid, rehearse and save, usually without having decided to.</p>
        <p>Each one is given a number, a classification and a page of its own, on the grounds that it probably belongs to more than one person.</p>
      </Part>
      <Part title="Why it exists">
        <p>Most peculiar habits are kept private for the simple reason that nobody asks. The result is a great many people who each believe they are the only one checking the door twice.</p>
        <p>Reading the index tends to correct this.</p>
      </Part>
      <Part title="How contributions work" note="Seven words is a perfectly good habit.">
        <p>Anyone can <Link href="/submit" className="link">submit an observation</Link>. No account is needed, and entries are anonymous unless you choose to leave a name.</p>
        <p>A person reads every submission. If it is accepted it receives the next archive number, which it keeps for good. Titles and descriptions may be edited for clarity or length, and entries may be moved to a better classification.</p>
        <p>You can also add a field note to an existing entry, or press “I do this too.” and leave it at that.</p>
      </Part>
      <Part title="How the archive is maintained">
        <p>The opening collection was written by the studio so that the drawers would not be empty. Those entries are marked as curated. Anything sent in by a visitor is marked as contributed.</p>
        <p>The archive currently holds {plural(o.total, "entry", "entries")}: {o.curated.toLocaleString("en-GB")} curated and {(o.total - o.curated).toLocaleString("en-GB")} contributed. Every figure on this site is counted from the records themselves.</p>
      </Part>
      <Part title="What is not accepted" note="If it needs a lawyer, it is not a habit.">
        <ul className="list-disc space-y-2 pl-5 marker:text-red">
          <li>Anything that identifies another person.</li>
          <li>Unkindness, including the clever sort.</li>
          <li>Habits that harm the person doing them, or anyone nearby.</li>
          <li>Advertising, links and slogans.</li>
        </ul>
        <p>Every entry and field note has a report link. Reports go to a person too.</p>
      </Part>
      <Part title="What is kept about you">
        <p>When you acknowledge a habit, a random identifier is stored in a cookie on your device. The archive keeps only a scrambled version of it, to stop the same acknowledgement being counted twice.</p>
        <p>To limit spam, a scrambled version of your network address is kept for about two days after you send something. There is no advertising and no visitor tracking.</p>
      </Part>
    </div>
  );
}
