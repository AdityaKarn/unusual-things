import type { MetadataRoute } from "next";
import { getOverview, rpc } from "@/lib/archive";
import { siteUrl } from "@/lib/config";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [slugs, overview] = await Promise.all([rpc<{ slug: string; approved_at: string }[]>("habit_slugs"), getOverview()]);
  return [
    ...["", "/index", "/classifications", "/random", "/familiarity", "/observatory", "/submit", "/about"].map((p) => ({ url: siteUrl + p })),
    ...overview.categories.map((c) => ({ url: `${siteUrl}/classifications/${c.slug}` })),
    ...slugs.map((s) => ({ url: `${siteUrl}/index/${s.slug}`, lastModified: s.approved_at })),
  ];
}
