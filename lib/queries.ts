import { prisma } from "./prisma";

// Count helpers for dashboard
export async function getDashboardCounts() {
  const [players, teams, uncommitted] = await Promise.all([
    prisma.player.count(),
    prisma.team.count(),
    prisma.player.count({ where: { portalStatus: "in_portal" } })
  ]);

  const lastIngest = await prisma.ingestionRun.findFirst({
    orderBy: { startedAt: "desc" }
  });

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000);
  const newTransfers = await prisma.transfer.count({
    where: { portalDate: { gte: sevenDaysAgo } }
  });

  return { players, teams, uncommitted, lastIngest, newTransfers };
}

export async function getPlayerWithDetails(id: string) {
  const player = await prisma.player.findUnique({
    where: { id },
    include: {
      previousTeam: true,
      committedTeam: true,
      seasonStats: { orderBy: { season: "desc" }, take: 1 },
      transfers: {
        orderBy: { portalDate: "desc" },
        include: { fromTeam: true, toTeam: true }
      }
    }
  });
  if (!player) return null;

  const analysis = await prisma.analysis.findFirst({
    where: {
      subjectType: "player",
      subjectKey: id
    },
    orderBy: { createdAt: "desc" }
  });

  // Parse JSON content if analysis exists
  if (analysis && typeof analysis.content === 'string') {
    analysis.content = JSON.parse(analysis.content);
  }

  return { player, latestStat: player.seasonStats[0] ?? null, transfers: player.transfers, analysis };
}

export async function listPlayers({
  page,
  pageSize,
  position,
  status,
  conference,
  minMinutes,
  metrics
}: {
  page: number;
  pageSize: number;
  position?: string;
  status?: "committed" | "uncommitted" | "in_portal";
  conference?: string;
  minMinutes?: number;
  metrics?: {
    minBpm?: number;
    minUsage?: number;
    minTs?: number;
  };
}) {
  const where: any = {};

  if (position) where.position = position;
  if (status) {
    if (status === "committed") where.portalStatus = "committed";
    else if (status === "uncommitted" || status === "in_portal") where.portalStatus = "in_portal";
  }

  if (conference) {
    where.OR = [
      { previousTeam: { conference } },
      { committedTeam: { conference } }
    ];
  }

  if (minMinutes || metrics?.minBpm || metrics?.minUsage || metrics?.minTs) {
    where.seasonStats = {
      some: {
        ...(minMinutes ? { minutes: { gte: minMinutes } } : {}),
        ...(metrics?.minBpm ? { bpm: { gte: metrics.minBpm } } : {}),
        ...(metrics?.minUsage ? { usage: { gte: metrics.minUsage } } : {}),
        ...(metrics?.minTs ? { tsPct: { gte: metrics.minTs } } : {})
      }
    };
  }

  const total = await prisma.player.count({ where });
  const players = await prisma.player.findMany({
    where,
    include: {
      previousTeam: true,
      committedTeam: true,
      seasonStats: { orderBy: { season: "desc" }, take: 1 }
    },
    orderBy: [{ name: "asc" }],
    skip: (page - 1) * pageSize,
    take: pageSize
  });

  return { total, players };
}

