import { prisma } from "@/lib/prisma";
import { RunIngestButton } from "@/components/RunIngestButton";

export default async function AdminIngestPage() {
  const logs = await prisma.ingestionRun.findMany({
    orderBy: { startedAt: "desc" },
    take: 10
  });

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Ingestion</h1>
      <RunIngestButton />

      <div className="rounded-lg border">
        <div className="border-b p-3 font-medium">Recent Runs</div>
        <div className="divide-y">
          {logs.map((l) => (
            <div key={l.id} className="p-3 text-sm">
              <div className="flex items-center justify-between">
                <div>
                  <div>
                    {new Date(l.startedAt).toLocaleString()} — {l.success ? "Success" : "Failed"}
                  </div>
                  <div className="text-muted-foreground">Source: {l.source}</div>
                </div>
                <div className="text-xs text-muted-foreground">{l.finishedAt ? `${(new Date(l.finishedAt).getTime() - new Date(l.startedAt).getTime())} ms` : "-"}</div>
              </div>
              {l.message && <div className="mt-1 text-muted-foreground">{l.message}</div>}
            </div>
          ))}
          {logs.length === 0 && <div className="p-3 text-sm text-muted-foreground">No runs yet.</div>}
        </div>
      </div>
    </div>
  );
}

