export type PortalStatus = "in_portal" | "committed" | "withdrawn";

export interface PlayerInputContext {
  playerId: string;
  name: string;
  position?: string | null;
  classYear?: number | null;
  height?: number | null; // inches
  weight?: number | null; // lbs
  latestStats?: {
    season: number;
    bpm?: number | null;
    obpm?: number | null;
    dbpm?: number | null;
    usage?: number | null;
    tsPct?: number | null;
    minutes?: number | null;
  } | null;
  transfers?: Array<{
    fromTeam?: string | null;
    toTeam?: string | null;
    portalDate?: string | null;
    commitmentDate?: string | null;
    status?: string | null;
  }>;
}

