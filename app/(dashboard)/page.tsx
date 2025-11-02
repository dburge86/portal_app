import { getDashboardCounts } from "@/lib/queries";
import { CountCard } from "@/components/CountCard";
import Link from "next/link";

export default async function DashboardPage() {
  const { players, teams, uncommitted, lastIngest, newTransfers } = await getDashboardCounts();

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Dashboard</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <CountCard label="Players" value={players} />
        <CountCard label="Teams" value={teams} />
        <CountCard label="Uncommitted" value={uncommitted} />
        <CountCard label="New transfers (7d)" value={newTransfers} />
      </div>

      <div className="rounded-lg border p-4">
        <div className="text-sm text-muted-foreground">Last Ingest</div>
        <div className="mt-1">
          {lastIngest ? (
            <div className="text-sm">
              <div>Source: {lastIngest.source}</div>
              <div>Started: {lastIngest.startedAt.toLocaleString()}</div>
              <div>Status: {lastIngest.success ? "Success" : "Failed"}</div>
            </div>
          ) : (
            <div className="text-sm">No ingests yet. Try the <Link href="/admin/ingest" className="underline">admin page</Link>.</div>
          )}
        </div>
      </div>
    </div>
  );
}

