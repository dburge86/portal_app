/**
 * cbbdata API adapter (no Selenium).
 *
 * In production:
 * - Provide CBB_API_BASE (defaults to https://www.cbbdata.com/api) and CBB_API_KEY in env
 * - Fetches real data from cbbdata API (Parquet format)
 *
 * In development or missing env vars:
 * - Returns a mocked dataset for ingest.
 */

import { randomUUID } from "node:crypto";
import * as parquet from "@dsnp/parquetjs";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import * as os from "node:os";

export type CbbPlayer = {
  externalId: string;
  name: string;
  position?: string;
  heightIn?: number;
  weightLb?: number;
  classYear?: number;
  previousTeam?: { id: string; name: string; nickname?: string; conference?: string } | null;
  committedTeam?: { id: string; name: string; nickname?: string; conference?: string } | null;
  portalStatus: "in_portal" | "committed" | "withdrawn";
  measurables?: Record<string, unknown>;
  seasonStats?: Array<{
    season: number;
    bpm?: number;
    obpm?: number;
    dbpm?: number;
    offEff?: number;
    defEff?: number;
    usage?: number;
    tsPct?: number;
    efgPct?: number;
    threePtPct?: number;
    ftPct?: number;
    astPct?: number;
    tovPct?: number;
    oRebPct?: number;
    dRebPct?: number;
    stlPct?: number;
    blkPct?: number;
    minutes?: number;
  }>;
  transfers?: Array<{
    fromTeamId?: string | null;
    toTeamId?: string | null;
    portalDate?: string | null;
    commitmentDate?: string | null;
    status?: string | null;
    sourceRef?: string | null;
  }>;
};

export type IngestBundle = {
  teams: Array<{ id: string; name: string; nickname?: string | null; conference?: string | null }>;
  players: CbbPlayer[];
};

const API_BASE = process.env.CBB_API_BASE || "https://www.cbbdata.com/api";
const hasRealApi = Boolean(process.env.CBB_API_KEY);

export async function fetchCbbBundle(): Promise<IngestBundle> {
  if (!hasRealApi) {
    // ---- MOCKED DATASET ----
    const teams = [
      { id: "t_dukes", name: "Dukes University", nickname: "Dukes", conference: "ACC" },
      { id: "t_hawks", name: "River Hawks", nickname: "Hawks", conference: "A-10" }
    ];
    const players: CbbPlayer[] = [
      {
        externalId: "p_alpha",
        name: "Jordan Pierce",
        position: "G",
        heightIn: 75,
        weightLb: 190,
        classYear: 2025,
        previousTeam: teams[0],
        committedTeam: null,
        portalStatus: "in_portal",
        seasonStats: [
          { season: 2024, bpm: 3.2, obpm: 2.0, dbpm: 1.2, usage: 25, tsPct: 0.57, minutes: 820 }
        ],
        transfers: [
          {
            fromTeamId: "t_dukes",
            toTeamId: null,
            portalDate: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(),
            commitmentDate: null,
            status: "entered",
            sourceRef: "mock://alpha"
          }
        ]
      },
      {
        externalId: "p_beta",
        name: "Marcus Lee",
        position: "F",
        heightIn: 80,
        weightLb: 215,
        classYear: 2024,
        previousTeam: teams[1],
        committedTeam: teams[0],
        portalStatus: "committed",
        seasonStats: [
          { season: 2024, bpm: 2.1, obpm: 1.3, dbpm: 0.8, usage: 22, tsPct: 0.55, minutes: 700 }
        ],
        transfers: [
          {
            fromTeamId: "t_hawks",
            toTeamId: "t_dukes",
            portalDate: new Date(Date.now() - 12 * 24 * 3600 * 1000).toISOString(),
            commitmentDate: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(),
            status: "committed",
            sourceRef: "mock://beta"
          }
        ]
      },
      {
        externalId: "p_gamma",
        name: "Chris Ward",
        position: "C",
        heightIn: 83,
        weightLb: 240,
        classYear: 2023,
        previousTeam: teams[1],
        committedTeam: null,
        portalStatus: "in_portal",
        seasonStats: [
          { season: 2024, bpm: 1.5, obpm: 0.5, dbpm: 1.0, usage: 19, tsPct: 0.53, minutes: 560 }
        ],
        transfers: []
      }
    ];

    return { teams, players };
  }

  // ---- REAL API PATH ----
  const key = process.env.CBB_API_KEY!;
  
  // Helper to fetch and parse Parquet files using @dsnp/parquetjs
  async function fetchParquet(url: string): Promise<any[]> {
    const response = await fetch(url);
    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}. Response: ${errorText.substring(0, 200)}`);
    }
    
    const buffer = Buffer.from(await response.arrayBuffer());
    
    // Check if it's actually a Parquet file (magic bytes: "PAR1")
    if (buffer.length < 4 || buffer.toString('ascii', 0, 4) !== 'PAR1') {
      // Might be JSON error response
      try {
        const text = buffer.toString('utf-8');
        const json = JSON.parse(text);
        throw new Error(`API returned JSON instead of Parquet: ${JSON.stringify(json)}`);
      } catch {
        throw new Error(`Response is not a valid Parquet file (missing PAR1 magic bytes). Size: ${buffer.length} bytes`);
      }
    }
    
    // Write to temp file since parquetjs only supports openFile
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cbb-parquet-'));
    const tempFile = path.join(tempDir, `data-${randomUUID()}.parquet`);
    
    try {
      await fs.writeFile(tempFile, buffer);
      const reader = await parquet.ParquetReader.openFile(tempFile);
      const cursor = reader.getCursor();
      const rows: any[] = [];
      
      let row;
      while ((row = await cursor.next())) {
        rows.push(row);
      }
      
      reader.close();
      return rows;
    } catch (error: any) {
      throw new Error(`Failed to parse Parquet file: ${error.message}. URL: ${url}`);
    } finally {
      // Clean up temp file and directory
      try {
        await fs.unlink(tempFile).catch(() => {});
        await fs.rmdir(tempDir).catch(() => {});
      } catch (e) {
        // Ignore cleanup errors
      }
    }
  }

  // Build URLs with API key as query parameter
  const teamsUrl = `${API_BASE}/data/teams?key=${encodeURIComponent(key)}`;
  const currentYear = new Date().getFullYear();
  const playersUrl = `${API_BASE}/torvik/player/season?key=${encodeURIComponent(key)}&year=${currentYear}`;

  // Fetch teams and players data
  const [teamsData, playersData] = await Promise.all([
    fetchParquet(teamsUrl),
    fetchParquet(playersUrl)
  ]);

  // Map teams data (adjust field names based on actual API response)
  const teamsMap = new Map<string, any>();
  const teams = teamsData.map((t: any) => {
    // cbbdata teams API might have different field names - adjust as needed
    const teamId = String(t.id || t.team_id || randomUUID());
    const team = {
      id: teamId,
      name: t.name || t.team || t.common_team || "Unknown",
      nickname: t.nickname || t.short_name || null,
      conference: t.conf || t.conference || null
    };
    teamsMap.set(teamId, team);
    return team;
  });

  // Map players data - infer transfer portal status from team changes
  // Note: cbbdata doesn't have explicit transfer portal data, so we'll use player season stats
  // and infer transfers from team changes between seasons
  const playersMap = new Map<string, CbbPlayer>();
  
  // Group players by name/id to track team changes
  for (const row of playersData) {
    const playerId = String(row.player_id || row.id || `${row.player}_${row.year || currentYear}`);
    const playerName = row.player || row.name || "Unknown";
    const teamName = row.team || row.team_name || null;
    const season = row.year || currentYear;
    
    // Find or create player
    let player = playersMap.get(playerId);
    if (!player) {
      // Try to find team by name
      const team = teams.find(t => 
        t.name.toLowerCase() === teamName?.toLowerCase() ||
        t.nickname?.toLowerCase() === teamName?.toLowerCase()
      );
      
      player = {
        externalId: playerId,
        name: playerName,
        position: row.pos || row.position || undefined,
        heightIn: row.height ? parseInt(String(row.height)) : undefined,
        weightLb: row.weight ? parseInt(String(row.weight)) : undefined,
        classYear: row.class || row.year ? parseInt(String(row.class || row.year)) : undefined,
        previousTeam: team || null,
        committedTeam: null, // Will be set if we detect a transfer
        portalStatus: "in_portal" as const, // Default, will be updated
        seasonStats: [],
        transfers: []
      };
      playersMap.set(playerId, player);
    }
    
    // Add season stats
    const stats = {
      season: parseInt(String(season)),
      bpm: row.bpm ? parseFloat(String(row.bpm)) : undefined,
      obpm: row.obpm ? parseFloat(String(row.obpm)) : undefined,
      dbpm: row.dbpm ? parseFloat(String(row.dbpm)) : undefined,
      offEff: row.adj_o || row.off_eff ? parseFloat(String(row.adj_o || row.off_eff)) : undefined,
      defEff: row.adj_d || row.def_eff ? parseFloat(String(row.adj_d || row.def_eff)) : undefined,
      usage: row.usg || row.usage ? parseFloat(String(row.usg || row.usage)) : undefined,
      tsPct: row.ts_pct || row.ts ? parseFloat(String(row.ts_pct || row.ts)) : undefined,
      efgPct: row.efg_pct || row.efg ? parseFloat(String(row.efg_pct || row.efg)) : undefined,
      threePtPct: row['3p%'] || row.three_pt_pct ? parseFloat(String(row['3p%'] || row.three_pt_pct)) : undefined,
      ftPct: row['ft%'] || row.ft_pct ? parseFloat(String(row['ft%'] || row.ft_pct)) : undefined,
      astPct: row.ast_pct || row.ast ? parseFloat(String(row.ast_pct || row.ast)) : undefined,
      tovPct: row.tov_pct || row.tov ? parseFloat(String(row.tov_pct || row.tov)) : undefined,
      oRebPct: row.oreb_pct || row.oreb ? parseFloat(String(row.oreb_pct || row.oreb)) : undefined,
      dRebPct: row.dreb_pct || row.dreb ? parseFloat(String(row.dreb_pct || row.dreb)) : undefined,
      stlPct: row.stl_pct || row.stl ? parseFloat(String(row.stl_pct || row.stl)) : undefined,
      blkPct: row.blk_pct || row.blk ? parseFloat(String(row.blk_pct || row.blk)) : undefined,
      minutes: row.min || row.minutes ? parseFloat(String(row.min || row.minutes)) : undefined
    };
    
    player.seasonStats!.push(stats);
    
    // Track team changes to infer transfers
    const currentTeam = teams.find(t => 
      t.name.toLowerCase() === teamName?.toLowerCase() ||
      t.nickname?.toLowerCase() === teamName?.toLowerCase()
    );
    
    if (currentTeam && player.previousTeam && player.previousTeam.id !== currentTeam.id) {
      // Player changed teams - infer transfer
      player.committedTeam = currentTeam;
      player.portalStatus = "committed";
      player.transfers!.push({
        fromTeamId: player.previousTeam.id,
        toTeamId: currentTeam.id,
        portalDate: new Date().toISOString(), // Approximate
        commitmentDate: new Date().toISOString(),
        status: "committed",
        sourceRef: `cbbdata:${randomUUID()}`
      });
    }
  }
  
  const players = Array.from(playersMap.values());

  return { teams, players };
}

