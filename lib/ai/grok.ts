import type { AIProvider, PlayerAnalysis, PlayerComparison, TeamFitNotes } from "./base";
import type { PlayerInputContext } from "../types";
import { truncate } from "./guardrails";

function mockPlayerAnalysis(player: PlayerInputContext): PlayerAnalysis {
  return {
    summary: `${player.name} profiles as a solid ${player.position ?? "player"} with scalable role.`,
    strengths: ["Rim pressure", "Rebounding", "Screen navigation"],
    weaknesses: ["Turnovers", "Off-ball attentiveness"],
    fitNotes: ["Switch-friendly schemes", "Prefer uptempo"],
    metricsCited: { bpm: player.latestStats?.bpm ?? 0, usage: player.latestStats?.usage ?? 0 }
  };
}

export const grokAdapter: AIProvider = {
  name: "grok",
  async analyzePlayer({ player, promptVersion }) {
    const key = process.env.GROK_API_KEY;
    if (!key) return mockPlayerAnalysis(player);

    // Minimal API example for xAI Grok (adjust to current API spec as needed)
    const res = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "grok-beta",
        messages: [
          {
            role: "system",
            content:
              "Return ONLY compact JSON with {summary, strengths[], weaknesses[], fitNotes[], metricsCited{}}"
          },
          {
            role: "user",
            content: truncate(
              [
                `PromptVersion:${promptVersion}`,
                `Player:${player.name} (${player.position ?? "NA"})`,
                `Class:${player.classYear ?? "NA"}`,
                `LatestStats:${JSON.stringify(player.latestStats)}`,
                `Transfers:${JSON.stringify(player.transfers?.slice(0, 3) ?? [])}`
              ].join("\n")
            )
          }
        ],
        temperature: 0.2
      })
    });

    if (!res.ok) {
      // fall back to mock on provider error
      return mockPlayerAnalysis(player);
    }

    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content ?? "{}";
    try {
      return JSON.parse(text);
    } catch {
      return mockPlayerAnalysis(player);
    }
  },

  async comparePlayers({ players }) {
    const compareTable = ["bpm", "tsPct", "usage"].map((metric) => {
      const row: any = { metric };
      for (const p of players) {
        row[p.name] = (p.latestStats as any)?.[metric] ?? null;
      }
      return row;
    });
    return { compareTable, verdict: "Tight comparison; depends on roster needs and usage bandwidth." };
  },

  async teamFitNotes({ teamName, players }) {
    return {
      notes: players.map((p) => `${p.name} could complement ${teamName} depth chart at ${p.position ?? "G/F/C"}.`)
    };
  }
};

