import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { PROMPT_VERSION } from "@/lib/ai/base";
import { getProvider } from "@/lib/ai";
import { composeRateKey, rateLimit } from "@/lib/rateLimit";
import { revalidatePath } from "next/cache";

export const runtime = "nodejs";

const BodySchema = z.object({
  playerId: z.string().min(1),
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

  const { playerId, provider: providerName, force } = parsed.data;

  // rate limit: per-IP + per-user
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? req.ip ?? "0.0.0.0";
  const key = composeRateKey({ ip, userId: session.user.id, route: "analyze:player" });
  const rl = rateLimit({ key, limit: 10, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429, headers: { "Retry-After": Math.ceil((rl.resetAt - Date.now()) / 1000).toString() } });
  }

  // Check cache
  const existing = await prisma.analysis.findFirst({
    where: {
      subjectType: "player",
      subjectKey: playerId,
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

  // Gather context
  const player = await prisma.player.findUnique({
    where: { id: playerId },
    include: {
      seasonStats: { orderBy: { season: "desc" }, take: 1 },
      transfers: { orderBy: { portalDate: "desc" }, include: { fromTeam: true, toTeam: true } }
    }
  });
  if (!player) return NextResponse.json({ error: "Player not found" }, { status: 404 });

  const provider = getProvider(providerName);
  const model = provider.name;

  const context = {
    playerId: player.id,
    name: player.name,
    position: player.position,
    classYear: player.classYear,
    height: player.height,
    weight: player.weight,
    latestStats: player.seasonStats[0]
      ? {
          season: player.seasonStats[0].season,
          bpm: player.seasonStats[0].bpm,
          obpm: player.seasonStats[0].obpm,
          dbpm: player.seasonStats[0].dbpm,
          usage: player.seasonStats[0].usage,
          tsPct: player.seasonStats[0].tsPct,
          minutes: player.seasonStats[0].minutes
        }
      : null,
    transfers: player.transfers.map((t) => ({
      fromTeam: t.fromTeam?.name ?? null,
      toTeam: t.toTeam?.name ?? null,
      portalDate: t.portalDate?.toISOString() ?? null,
      commitmentDate: t.commitmentDate?.toISOString() ?? null,
      status: t.status ?? null
    }))
  };

  const content = await provider.analyzePlayer({ player: context, promptVersion: PROMPT_VERSION });

  const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000);
  const created = await prisma.analysis.create({
    data: {
      subjectType: "player",
      subjectKey: playerId,
      provider: provider.name,
      model,
      promptVersion: PROMPT_VERSION,
      content: JSON.stringify(content),
      expiresAt
    }
  });

  // Parse content for response
  created.content = content as any;

  // Revalidate the player page
  revalidatePath(`/players/${playerId}`);

  return NextResponse.json({ cached: false, analysis: created });
}

