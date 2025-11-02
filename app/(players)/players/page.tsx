import Link from "next/link";
import { listPlayers } from "@/lib/queries";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";

export const dynamic = "force-dynamic";

function parseNum(v?: string | string[]) {
  if (!v) return undefined;
  const s = Array.isArray(v) ? v[0] : v;
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}

export default async function PlayersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const page = parseNum(params.page) ?? 1;
  const pageSize = 20;
  const position = (params.position as string) || undefined;
  const status = (params.status as "committed" | "uncommitted" | "in_portal") || undefined;
  const conference = (params.conference as string) || undefined;
  const minMinutes = parseNum(params.minMinutes);
  const minBpm = parseNum(params.minBpm);
  const minTs = parseNum(params.minTs);
  const minUsage = parseNum(params.minUsage);

  const { total, players } = await listPlayers({
    page,
    pageSize,
    position,
    status,
    conference,
    minMinutes,
    metrics: { minBpm, minTs, minUsage }
  });

  const qs = new URLSearchParams(
    Object.entries({ position, status, conference, minMinutes, minBpm, minTs, minUsage })
      .filter(([, v]) => v !== undefined && v !== "")
      .map(([k, v]) => [k, String(v)])
  );

  const nextPage = page * pageSize < total ? page + 1 : null;
  const prevPage = page > 1 ? page - 1 : null;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Players</h1>

      {/* Filters */}
      <form className="grid grid-cols-2 gap-3 md:grid-cols-6">
        <div>
          <label className="text-sm">Position</label>
          <Input name="position" placeholder="G / F / C" defaultValue={position ?? ""} />
        </div>
        <div>
          <label className="text-sm">Status</label>
          <Input name="status" placeholder="committed / in_portal" defaultValue={status ?? ""} />
        </div>
        <div>
          <label className="text-sm">Conference</label>
          <Input name="conference" placeholder="ACC / SEC / ..." defaultValue={conference ?? ""} />
        </div>
        <div>
          <label className="text-sm">Min Minutes</label>
          <Input name="minMinutes" placeholder="500" defaultValue={minMinutes ?? ""} />
        </div>
        <div>
          <label className="text-sm">Min BPM</label>
          <Input name="minBpm" placeholder="1.0" defaultValue={minBpm ?? ""} />
        </div>
        <div>
          <label className="text-sm">Min TS%</label>
          <Input name="minTs" placeholder="0.54" defaultValue={minTs ?? ""} />
        </div>
        <div className="col-span-2 md:col-span-6">
          <button className="rounded-md border px-3 py-2 text-sm" type="submit">
            Apply Filters
          </button>
        </div>
      </form>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Player</TableHead>
            <TableHead>Pos</TableHead>
            <TableHead>Class</TableHead>
            <TableHead>Prev Team</TableHead>
            <TableHead>Committed Team</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>BPM</TableHead>
            <TableHead>TS%</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {players.map((p) => {
            const s = p.seasonStats[0];
            return (
              <TableRow key={p.id}>
                <TableCell>
                  <Link className="underline" href={`/players/${p.id}`}>{p.name}</Link>
                </TableCell>
                <TableCell>{p.position ?? "-"}</TableCell>
                <TableCell>{p.classYear ?? "-"}</TableCell>
                <TableCell>{p.previousTeam?.name ?? "-"}</TableCell>
                <TableCell>{p.committedTeam?.name ?? "-"}</TableCell>
                <TableCell>{p.portalStatus}</TableCell>
                <TableCell>{s?.bpm?.toFixed(2) ?? "-"}</TableCell>
                <TableCell>{s?.tsPct != null ? s.tsPct.toFixed(2) : "-"}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
        </div>
        <div className="flex items-center gap-2">
          {prevPage && <Link className="rounded-md border px-3 py-1 text-sm" href={`/players?${qs}&page=${prevPage}`}>Prev</Link>}
          {nextPage && <Link className="rounded-md border px-3 py-1 text-sm" href={`/players?${qs}&page=${nextPage}`}>Next</Link>}
        </div>
      </div>
    </div>
  );
}

