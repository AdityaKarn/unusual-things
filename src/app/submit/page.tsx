import type { Metadata } from "next";
import { SubmissionForm } from "@/components/SubmissionForm";
import { getOverview } from "@/lib/archive";
import { formatDate } from "@/lib/format";
import { issueFormToken } from "@/lib/visitor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Submit an observation",
  description: "Document a small behaviour, a private ritual or something you thought was only yours.",
  alternates: { canonical: "/submit" },
};

export default async function Submit() {
  const { categories } = await getOverview();
  return (
    <div className="wrap grid gap-x-10 gap-y-12 pt-8 md:pt-14 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <h1 className="text-head">Submit an observation</h1>
        <p className="mt-7 max-w-[40ch] font-serif text-lead">Every person has at least one. Something they do for no particular reason. Something they have never thought to explain. Something they assumed everyone did.</p>
        <p className="mt-4 font-serif text-lead">We would like to hear about yours.</p>
        <p className="mt-8 max-w-[40ch] text-small text-ink-soft">Every submission is read by a person before it is published. Please leave out other people’s names, addresses and anything you would not want on a public page.</p>
      </div>
      <div className="lg:col-span-6 lg:col-start-7">
        <SubmissionForm categories={categories.map(({ slug, name }) => ({ slug, name }))} token={issueFormToken()} today={formatDate(new Date().toISOString())} />
      </div>
    </div>
  );
}
