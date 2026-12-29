import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { gated } from "@/lib/archive";
import { ArchiveError } from "@/lib/archive/errors";
import { clientHash, visitorHash } from "@/lib/visitor";

const STATUS = { rate_limited: 429, not_found: 404, forbidden: 403, invalid: 400, in_use: 409, duplicate: 409, unavailable: 503 };

async function set(request: NextRequest, ctx: { params: Promise<{ id: string }> }, on: boolean) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const id = z.uuid().safeParse((await ctx.params).id);
  if (!id.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  try {
    const result = await gated<{ acknowledged: boolean; count: number }>("set_acknowledgement", {
      p_client: await clientHash(), p_visitor: await visitorHash({ create: true }), p_habit: id.data, p_on: on,
    });
    return NextResponse.json(result);
  } catch (e) {
    const code = e instanceof ArchiveError ? e.code : "unavailable";
    if (code === "unavailable" || code === "forbidden") console.error("Acknowledgement failed:", e);
    return NextResponse.json({ error: code }, { status: STATUS[code] });
  }
}

export const PUT = (r: NextRequest, c: { params: Promise<{ id: string }> }) => set(r, c, true);
export const DELETE = (r: NextRequest, c: { params: Promise<{ id: string }> }) => set(r, c, false);
