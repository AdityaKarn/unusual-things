import { NextRequest, NextResponse } from "next/server";
import { searchHabits } from "@/lib/archive";
import { MAX_SHOWN, PAGE_SIZE, parseState } from "@/lib/filters";

export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const number = (name: string, fallback: number, max: number) => {
    const n = Number.parseInt(p.get(name) ?? "", 10);
    return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : fallback;
  };
  try {
    const page = await searchHabits(parseState(p), number("limit", PAGE_SIZE, MAX_SHOWN) || PAGE_SIZE, number("offset", 0, 100_000));
    return NextResponse.json(page, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("Search failed:", e);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
