import Link from "next/link";

async function getFits(teamId: string) {
  const res = await fetch(`${process.env.NEXTAUTH_URL || "http://localhost:3000"}/api/teams/${teamId}/fits`, {
    cache: "no-store"
  });
  if (!res.ok) return { fits: [], team: null as any };
  return res.json();
}

export default async function TeamFitsPage({ params }: { params: { id: string } }) {
  const { fits, team } = await getFits(params.id);
  if (!team) return <div>Team not found.</div>;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">{team.name} — Suggested Fits</h1>
      {fits.length === 0 ? (
        <div className="text-sm text-muted-foreground">No suggested fits.</div>
      ) : (
        <ul className="divide-y rounded-lg border">
          {fits.map((f: any) => (
            <li key={f.player.id} className="flex items-center justify-between p-3 text-sm">
              <div>
                <div className="font-medium">
                  <Link href={`/players/${f.player.id}`} className="underline">{f.player.name}</Link>
                  <span className="ml-2 text-muted-foreground">{f.player.position ?? "-"}</span>
                </div>
                <div className="text-muted-foreground">
                  BPM: {f.latestStat?.bpm?.toFixed(2) ?? "—"} • TS%: {f.latestStat?.tsPct?.toFixed(2) ?? "—"} • Minutes: {f.latestStat?.minutes?.toFixed(0) ?? "—"}
                </div>
              </div>
              <div className="max-w-md text-right text-muted-foreground">{f.note}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

