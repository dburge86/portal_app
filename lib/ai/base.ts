import type { PlayerInputContext } from "../types";

export const PROMPT_VERSION = "portal-v1";

export type ProviderName = "gemini" | "grok";

export type PlayerAnalysis = {
  summary: string;
  strengths: string[];
  weaknesses: string[];
  fitNotes: string[];
  metricsCited: Record<string, number>;
};

export type PlayerComparison = {
  compareTable: Array<{
    metric: string;
    [playerName: string]: number | string | null;
  }>;
  verdict: string;
};

export type TeamFitNotes = {
  notes: string[];
};

export interface AIProvider {
  name: ProviderName;
  analyzePlayer(input: {
    player: PlayerInputContext;
    promptVersion: string;
  }): Promise<PlayerAnalysis>;
  comparePlayers(input: {
    players: PlayerInputContext[];
    promptVersion: string;
  }): Promise<PlayerComparison>;
  teamFitNotes(input: {
    teamName: string;
    players: PlayerInputContext[];
    promptVersion: string;
  }): Promise<TeamFitNotes>;
}

