import { prisma } from "@/lib/prisma";

async function main() {
  // Teams
  const dukes = await prisma.team.upsert({
    where: { id: "seed_dukes" },
    update: {},
    create: {
      id: "seed_dukes",
      name: "Dukes University",
      nickname: "Dukes",
      conference: "ACC"
    }
  });

  const hawks = await prisma.team.upsert({
    where: { id: "seed_hawks" },
    update: {},
    create: {
      id: "seed_hawks",
      name: "River Hawks",
      nickname: "Hawks",
      conference: "A-10"
    }
  });

  // Players
  const p1 = await prisma.player.upsert({
    where: { id: "seed_p1" },
    update: {},
    create: {
      id: "seed_p1",
      name: "Jordan Pierce",
      position: "G",
      height: 75,
      weight: 190,
      classYear: 2025,
      previousTeamId: dukes.id,
      portalStatus: "in_portal",
      seasonStats: {
        create: [{ season: 2024, bpm: 3.1, obpm: 2.0, dbpm: 1.1, usage: 24, tsPct: 0.56, minutes: 800 }]
      }
    }
  });

  const p2 = await prisma.player.upsert({
    where: { id: "seed_p2" },
    update: {},
    create: {
      id: "seed_p2",
      name: "Marcus Lee",
      position: "F",
      height: 80,
      weight: 215,
      classYear: 2024,
      previousTeamId: hawks.id,
      committedTeamId: dukes.id,
      portalStatus: "committed",
      seasonStats: {
        create: [{ season: 2024, bpm: 2.2, obpm: 1.4, dbpm: 0.8, usage: 21, tsPct: 0.55, minutes: 720 }]
      }
    }
  });

  const p3 = await prisma.player.upsert({
    where: { id: "seed_p3" },
    update: {},
    create: {
      id: "seed_p3",
      name: "Chris Ward",
      position: "C",
      height: 83,
      weight: 240,
      classYear: 2023,
      previousTeamId: hawks.id,
      portalStatus: "in_portal",
      seasonStats: {
        create: [{ season: 2024, bpm: 1.6, obpm: 0.6, dbpm: 1.0, usage: 19, tsPct: 0.53, minutes: 560 }]
      }
    }
  });

  await prisma.transfer.upsert({
    where: { id: "seed_tr1" },
    update: {},
    create: {
      id: "seed_tr1",
      playerId: p2.id,
      fromTeamId: hawks.id,
      toTeamId: dukes.id,
      portalDate: new Date(Date.now() - 10 * 24 * 3600 * 1000),
      commitmentDate: new Date(Date.now() - 2 * 24 * 3600 * 1000),
      status: "committed",
      sourceRef: "seed"
    }
  });

  console.log("Seed complete.");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });

