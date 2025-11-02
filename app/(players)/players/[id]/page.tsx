import { auth } from "@/auth";
import { getPlayerWithDetails } from "@/lib/queries";
import { Badge } from "@/components/ui/badge";
import { GenerateReportButton } from "@/components/GenerateReportButton";

export default async function PlayerDetailPage({ params }: { params: { id: string } }) {
  const data = await getPlayerWithDetails(params.id);
  const session = await auth();
  if (!data) return <div>Player not found.</div>;

  const { player, latestStat, transfers, analysis } = data;
  const isAdmin = session?.user?.role === "admin";

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold">{player.name}</h1>
          <div className="text-sm text-muted-foreground">
            {player.position ?? "—"} • Class {player.classYear ?? "—"} • {player.height ? `${player.height}"` : "—"} / {player.weight ? `${player.weight} lb` : "—"}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <Badge>Prev: {player.previousTeam?.name ?? "—"}</Badge>
            <Badge variant="secondary">Committed: {player.committedTeam?.name ?? "—"}</Badge>
            <Badge variant="outline">Status: {player.portalStatus}</Badge>
          </div>
        </div>
        {isAdmin && <GenerateReportButton playerId={player.id} />}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border p-4 md:col-span-2">
          <h2 className="font-medium">Latest Season</h2>
          {latestStat ? (
            <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
              <div>Season: {latestStat.season}</div>
              <div>BPM: {latestStat.bpm?.toFixed(2) ?? "—"}</div>
              <div>OBPM: {latestStat.obpm?.toFixed(2) ?? "—"}</div>
              <div>DBPM: {latestStat.dbpm?.toFixed(2) ?? "—"}</div>
              <div>Usage: {latestStat.usage?.toFixed(1) ?? "—"}</div>
              <div>TS%: {latestStat.tsPct?.toFixed(2) ?? "—"}</div>
              <div>Minutes: {latestStat.minutes?.toFixed(0) ?? "—"}</div>
            </div>
          ) : (
            <div className="text-sm text-muted-foreground">No stats.</div>
          )}
        </div>

        <div className="rounded-lg border p-4">
          <h2 className="font-medium">Transfer Timeline</h2>
          <div className="mt-2 space-y-2 text-sm">
            {transfers.length ? (
              transfers.map((t) => (
                <div key={t.id} className="rounded-md border p-2">
                  <div>Status: {t.status ?? "—"}</div>
                  <div>From: {t.fromTeam?.name ?? "—"}</div>
                  <div>To: {t.toTeam?.name ?? "—"}</div>
                  <div>Portal: {t.portalDate ? new Date(t.portalDate).toLocaleDateString() : "—"}</div>
                  <div>Commitment: {t.commitmentDate ? new Date(t.commitmentDate).toLocaleDateString() : "—"}</div>
                </div>
              ))
            ) : (
              <div className="text-muted-foreground">No transfer records.</div>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-lg border p-4">
        <h2 className="font-medium">Scouting Report</h2>
        {!analysis ? (
          <div className="text-sm text-muted-foreground">
            No cached analysis. {isAdmin ? "Use Generate / Refresh to create one." : "Sign in as admin to generate."}
          </div>
        ) : (
          <div className="mt-2 text-sm">
            {(() => {
              const content = typeof analysis.content === 'string' ? JSON.parse(analysis.content) : analysis.content;
              return (
                <>
                  <div className="font-medium">{content.summary}</div>
                  <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div>
                      <div className="font-medium">Strengths</div>
                      <ul className="ml-4 list-disc">
                        {content.strengths?.map((s: string, i: number) => <li key={i}>{s}</li>)}
                      </ul>
                    </div>
                    <div>
                      <div className="font-medium">Weaknesses</div>
                      <ul className="ml-4 list-disc">
                        {content.weaknesses?.map((s: string, i: number) => <li key={i}>{s}</li>)}
                      </ul>
                    </div>
                    <div>
                      <div className="font-medium">Fit Notes</div>
                      <ul className="ml-4 list-disc">
                        {content.fitNotes?.map((s: string, i: number) => <li key={i}>{s}</li>)}
                      </ul>
                    </div>
                  </div>
                  <div className="mt-2 text-xs text-muted-foreground">
                    Provider: {analysis.provider} • Model: {analysis.model} • Prompt: {analysis.promptVersion} • Updated: {new Date(analysis.createdAt).toLocaleString()}
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
}

