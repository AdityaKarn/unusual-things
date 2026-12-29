import { NextRequest, NextResponse } from "next/server";
import { getRandom } from "@/lib/archive";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export async function GET(request: NextRequest) {
  const exclude = (request.nextUrl.searchParams.get("exclude") ?? "").split(",").filter((id) => UUID.test(id)).slice(0, 60);
  try {
    // Once everything has been seen, start again, avoiding only the entry on screen.
    let [habit] = await getRandom(1, exclude);
    if (!habit) [habit] = await getRandom(1, exclude.slice(-1));
    return NextResponse.json({ habit: habit ?? null }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("Random entry failed:", e);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
