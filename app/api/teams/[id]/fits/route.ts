import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Simple heuristic: suggest uncommitted (in_portal) players with minutes >= 400 and tsPct >= 0.53
export async function GET(_: Request, { params }: { params: { id: string } }) {
  const team = await prisma.team.findUnique({ where: { id: params.id } });
  if (!team) return NextResponse.json({ error: "Team not found" }, { status: 404 });

  const candidates = await prisma.player.findMany({
    where: {
      portalStatus: "in_portal",
      committedTeamId: null
    },
    include: {
      seasonStats: { orderBy: { season: "desc" }, take: 1 }
    }
  });

  const fits = candidates
    .filter((p) => {
      const s = p.seasonStats[0];
      return (s?.minutes ?? 0) >= 400 && (s?.tsPct ?? 0) >= 0.53;
    })
    .map((p) => ({
      player: { id: p.id, name: p.name, position: p.position },
      latestStat: p.seasonStats[0] ?? null,
      note: `${p.name} fits ${team.name} for spacing + minutes load.`
    }))
    .slice(0, 20);

  return NextResponse.json({ team, fits });
}

