import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fetchCbbBundle } from "@/lib/cbb/adapter";
import { revalidatePath } from "next/cache";

export const runtime = "nodejs";

export async function POST() {
  const startedAt = new Date();
  const run = await prisma.ingestionRun.create({
    data: { source: "cbbdata", startedAt, success: false }
  });

  try {
    const bundle = await fetchCbbBundle();

    let teamUpserts = 0;
    for (const t of bundle.teams) {
      await prisma.team.upsert({
        where: { id: t.id },
        update: { name: t.name, nickname: t.nickname, conference: t.conference },
        create: { id: t.id, name: t.name, nickname: t.nickname, conference: t.conference }
      });
      teamUpserts++;
    }

    let playerUpserts = 0;
    let statUpserts = 0;
    let transferUpserts = 0;

    for (const p of bundle.players) {
      const created = await prisma.player.upsert({
        where: { id: p.externalId },
        update: {
          name: p.name,
          position: p.position,
          height: p.heightIn ?? null,
          weight: p.weightLb ?? null,
          classYear: p.classYear ?? null,
          previousTeamId: p.previousTeam?.id ?? null,
          committedTeamId: p.committedTeam?.id ?? null,
          portalStatus: p.portalStatus,
          measurables: p.measurables ? JSON.stringify(p.measurables) : null
        },
        create: {
          id: p.externalId,
          name: p.name,
          position: p.position,
          height: p.heightIn ?? null,
          weight: p.weightLb ?? null,
          classYear: p.classYear ?? null,
          previousTeamId: p.previousTeam?.id ?? null,
          committedTeamId: p.committedTeam?.id ?? null,
          portalStatus: p.portalStatus,
          measurables: p.measurables ? JSON.stringify(p.measurables) : null
        }
      });
      playerUpserts++;

      for (const s of p.seasonStats ?? []) {
        await prisma.seasonStat.upsert({
          where: {
            // composite alternative: can't on SQLite; use id
            id: `${created.id}_${s.season}`
          },
          update: {
            bpm: s.bpm ?? null,
            obpm: s.obpm ?? null,
            dbpm: s.dbpm ?? null,
            offEff: s.offEff ?? null,
            defEff: s.defEff ?? null,
            usage: s.usage ?? null,
            tsPct: s.tsPct ?? null,
            efgPct: s.efgPct ?? null,
            p3Pct: s.threePtPct ?? null,
            ftPct: s.ftPct ?? null,
            astPct: s.astPct ?? null,
            tovPct: s.tovPct ?? null,
            oRebPct: s.oRebPct ?? null,
            dRebPct: s.dRebPct ?? null,
            stlPct: s.stlPct ?? null,
            blkPct: s.blkPct ?? null,
            minutes: s.minutes ?? null
          },
          create: {
            id: `${created.id}_${s.season}`,
            playerId: created.id,
            season: s.season,
            bpm: s.bpm ?? null,
            obpm: s.obpm ?? null,
            dbpm: s.dbpm ?? null,
            offEff: s.offEff ?? null,
            defEff: s.defEff ?? null,
            usage: s.usage ?? null,
            tsPct: s.tsPct ?? null,
            efgPct: s.efgPct ?? null,
            p3Pct: s.threePtPct ?? null,
            ftPct: s.ftPct ?? null,
            astPct: s.astPct ?? null,
            tovPct: s.tovPct ?? null,
            oRebPct: s.oRebPct ?? null,
            dRebPct: s.dRebPct ?? null,
            stlPct: s.stlPct ?? null,
            blkPct: s.blkPct ?? null,
            minutes: s.minutes ?? null
          }
        });
        statUpserts++;
      }

      for (const t of p.transfers ?? []) {
        const id = `${created.id}_${t.portalDate ?? "na"}_${t.toTeamId ?? "na"}`;
        await prisma.transfer.upsert({
          where: { id },
          update: {
            playerId: created.id,
            fromTeamId: t.fromTeamId ?? null,
            toTeamId: t.toTeamId ?? null,
            portalDate: t.portalDate ? new Date(t.portalDate) : null,
            commitmentDate: t.commitmentDate ? new Date(t.commitmentDate) : null,
            status: t.status ?? null,
            sourceRef: t.sourceRef ?? null
          },
          create: {
            id,
            playerId: created.id,
            fromTeamId: t.fromTeamId ?? null,
            toTeamId: t.toTeamId ?? null,
            portalDate: t.portalDate ? new Date(t.portalDate) : null,
            commitmentDate: t.commitmentDate ? new Date(t.commitmentDate) : null,
            status: t.status ?? null,
            sourceRef: t.sourceRef ?? null
          }
        });
        transferUpserts++;
      }
    }

    const finishedAt = new Date();
    const durationMs = finishedAt.getTime() - startedAt.getTime();

    await prisma.ingestionRun.update({
      where: { id: run.id },
      data: {
        finishedAt,
        success: true,
        itemCounts: JSON.stringify({
          teamUpserts,
          playerUpserts,
          statUpserts,
          transferUpserts
        }),
        message: "Ingest completed."
      }
    });

    // Revalidate affected pages
    revalidatePath("/");
    revalidatePath("/players");

    return NextResponse.json(
      { counts: { teamUpserts, playerUpserts, statUpserts, transferUpserts }, durationMs },
      { status: 200 }
    );
  } catch (error: any) {
    await prisma.ingestionRun.update({
      where: { id: run.id },
      data: {
        finishedAt: new Date(),
        success: false,
        message: error?.message ?? String(error)
      }
    });
    return NextResponse.json({ error: "Ingest failed", detail: error?.message ?? String(error) }, { status: 500 });
  }
}

