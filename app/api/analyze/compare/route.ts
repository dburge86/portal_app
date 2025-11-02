import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { PROMPT_VERSION } from "@/lib/ai/base";
import { getProvider } from "@/lib/ai";
import { composeRateKey, rateLimit } from "@/lib/rateLimit";

export const runtime = "nodejs";

const BodySchema = z.object({
  playerIds: z.array(z.string().min(1)).min(2).max(3),
  provider: z.enum(["gemini", "grok"]).optional(),
  force: z.boolean().optional()
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || !session.user || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body", issues: parsed.error.issues }, { status: 400 });
  }

  const { playerIds, provider: providerName, force } = parsed.data;
  const keyStr = [...playerIds].sort().join("|");

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? req.ip ?? "0.0.0.0";
  const key = composeRateKey({ ip, userId: session.user.id, route: "analyze:compare" });
  const rl = rateLimit({ key, limit: 10, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const existing = await prisma.analysis.findFirst({
    where: {
      subjectType: "comparison",
      subjectKey: keyStr,
      provider: providerName ?? "gemini",
      promptVersion: PROMPT_VERSION,
      expiresAt: { gt: new Date() }
    }
  });
  if (existing && !force) {
    // Parse JSON content for response
    const parsedExisting = {
      ...existing,
      content: typeof existing.content === 'string' ? JSON.parse(existing.content) : existing.content
    };
    return NextResponse.json({ cached: true, analysis: parsedExisting });
  }

  const players = await prisma.player.findMany({
    where: { id: { in: playerIds } },
    include: { seasonStats: { orderBy: { season: "desc" }, take: 1 } }
  });

  const provider = getProvider(providerName);
  const content = await provider.comparePlayers({
    players: players.map((p) => ({
      playerId: p.id,
      name: p.name,
      position: p.position,
      classYear: p.classYear,
      height: p.height,
      weight: p.weight,
      latestStats: p.seasonStats[0]
        ? {
            season: p.seasonStats[0].season,
            bpm: p.seasonStats[0].bpm,
            obpm: p.seasonStats[0].obpm,
            dbpm: p.seasonStats[0].dbpm,
            usage: p.seasonStats[0].usage,
            tsPct: p.seasonStats[0].tsPct,
            minutes: p.seasonStats[0].minutes
          }
        : null,
      transfers: []
    })),
    promptVersion: PROMPT_VERSION
  });

  const created = await prisma.analysis.create({
    data: {
      subjectType: "comparison",
      subjectKey: keyStr,
      provider: provider.name,
      model: provider.name,
      promptVersion: PROMPT_VERSION,
      content: JSON.stringify(content),
      expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000)
    }
  });

  // Parse content for response
  created.content = content as any;

  return NextResponse.json({ cached: false, analysis: created });
}

