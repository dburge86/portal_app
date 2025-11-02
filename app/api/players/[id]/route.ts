import { NextResponse } from "next/server";
import { getPlayerWithDetails } from "@/lib/queries";

export const runtime = "nodejs";

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const data = await getPlayerWithDetails(params.id);
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(data);
}

