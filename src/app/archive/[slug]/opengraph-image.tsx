import { notFound } from "next/navigation";
import { getHabit } from "@/lib/archive";
import { shareImage, size } from "@/lib/share-image";
export { size };
export const contentType = "image/png";
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const record = await getHabit((await params).slug);
  if (!record) notFound();
  const { habit } = record;
  return shareImage({ number: habit.archive_number, title: habit.title, footer: habit.category_name });
}
