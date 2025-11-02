import { NextResponse } from "next/server";
import { listPlayers } from "@/lib/queries";

export const runtime = "nodejs";

function num(v: string | null, d?: number) {
  if (!v) return d;
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  const page = num(searchParams.get("page"), 1)!;
  const pageSize = num(searchParams.get("pageSize"), 20)!;
  const position = searchParams.get("position") ?? undefined;
  const status = (searchParams.get("status") as any) ?? undefined;
  const conference = searchParams.get("conference") ?? undefined;

  const minMinutes = num(searchParams.get("minMinutes"));
  const minBpm = num(searchParams.get("minBpm"));
  const minTs = num(searchParams.get("minTs"));
  const minUsage = num(searchParams.get("minUsage"));

  const data = await listPlayers({
    page,
    pageSize,
    position,
    status,
    conference,
    minMinutes,
    metrics: { minBpm, minTs, minUsage }
  });

  return NextResponse.json(data);
}

