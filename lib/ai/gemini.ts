import type { AIProvider, PlayerAnalysis, PlayerComparison, TeamFitNotes } from "./base";
import type { PlayerInputContext } from "../types";
import { truncate, withRetries, assertCircuitClosed, openCircuit } from "./guardrails";

const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent";

function mockPlayerAnalysis(player: PlayerInputContext): PlayerAnalysis {
  const n = player.name;
  const bpm = player.latestStats?.bpm ?? 0;
  const ts = player.latestStats?.tsPct ?? 0.54;
  return {
    summary: `${n} projects as a rotational ${player.position ?? "player"} with ${bpm >= 2 ? "plus" : "average"} impact.`,
    strengths: ["Decision making", "On-ball defense", "Transition play"],
    weaknesses: ["Left-hand finishing", "Handle vs pressure"],
    fitNotes: ["Thrives in pace-and-space", "Needs shooters around to maximize driving lanes"],
    metricsCited: { bpm: bpm, tsPct: ts }
  };
}

export const geminiAdapter: AIProvider = {
  name: "gemini",
  async analyzePlayer({ player, promptVersion }) {
    const key = process.env.GEMINI_API_KEY;
    const content = JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: truncate(
                [
                  `You are an analyst. Return concise JSON with fields {summary, strengths, weaknesses, fitNotes, metricsCited}.`,
                  `PromptVersion:${promptVersion}`,
                  `Player:${player.name}`,
                  `Pos:${player.position ?? "NA"} Class:${player.classYear ?? "NA"}`,
                  `Latest:${JSON.stringify(player.latestStats)}`,
                  `Transfers:${JSON.stringify(player.transfers?.slice(0, 3) ?? [])}`
                ].join("\n")
              )
            }
          ]
        }
      ],
      generationConfig: { temperature: 0.2, candidateCount: 1 }
    });

    if (!key) {
      return mockPlayerAnalysis(player);
    }

    assertCircuitClosed();

    try {
      return await withRetries(async () => {
        const res = await fetch(`${GEMINI_ENDPOINT}?key=${key}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: content
        });
        if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
        const data = await res.json();

        // Try to parse JSON from the text
        const text: string =
          data?.candidates?.[0]?.content?.parts?.[0]?.text ??
          data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join("\n") ??
          "{}";

        try {
          const parsed = JSON.parse(extractJson(text));
          return normalizeAnalysis(parsed, player);
        } catch {
          // fallback mock if parsing fails
          return mockPlayerAnalysis(player);
        }
      });
    } catch (e) {
      openCircuit();
      throw e;
    }
  },

  async comparePlayers({ players, promptVersion }) {
    // Provider-agnostic simple mock; real call would mirror analyzePlayer
    const compareTable = ["bpm", "tsPct", "usage"].map((metric) => {
      const row: any = { metric };
      for (const p of players) {
        const val = (p.latestStats as any)?.[metric] ?? null;
        row[p.name] = val;
      }
      return row;
    });
    return {
      compareTable,
      verdict: `Based on BPM and TS%, ${bestByMetric(players, "bpm")} has the highest overall impact.`,
    };
  },

  async teamFitNotes({ teamName, players }) {
    return {
      notes: players.map(
        (p) => `${p.name}: potential rotational fit at ${p.position ?? "multiple positions"} for ${teamName}.`
      )
    };
  }
};

function bestByMetric(players: PlayerInputContext[], metric: string) {
  let best = players[0];
  let bestVal = (players[0].latestStats as any)?.[metric] ?? -Infinity;
  for (const p of players.slice(1)) {
    const v = (p.latestStats as any)?.[metric] ?? -Infinity;
    if (v > bestVal) {
      best = p;
      bestVal = v;
    }
  }
  return best.name;
}

function extractJson(text: string): string {
  // Attempt to extract a JSON block from a possibly chatty response
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start >= 0 && end > start) return text.slice(start, end + 1);
  return "{}";
}

function normalizeAnalysis(obj: any, player: PlayerInputContext): PlayerAnalysis {
  return {
    summary: String(obj.summary ?? `Summary for ${player.name}`),
    strengths: Array.isArray(obj.strengths) ? obj.strengths.map(String) : [],
    weaknesses: Array.isArray(obj.weaknesses) ? obj.weaknesses.map(String) : [],
    fitNotes: Array.isArray(obj.fitNotes) ? obj.fitNotes.map(String) : [],
    metricsCited: typeof obj.metricsCited === "object" && obj.metricsCited
      ? obj.metricsCited
      : { bpm: player.latestStats?.bpm ?? 0 }
  };
}

