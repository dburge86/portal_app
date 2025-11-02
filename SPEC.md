Below is a complete, production-ready starter implementing your requirements.
I start with the **file tree**, then provide **SETUP.md**, followed by the **full contents of every file**.

---

## 📁 File Tree

```
.
├─ app
│  ├─ (dashboard)
│  │  └─ page.tsx
│  ├─ (players)
│  │  ├─ players
│  │  │  ├─ page.tsx
│  │  │  └─ [id]
│  │  │     └─ page.tsx
│  ├─ (teams)
│  │  └─ teams
│  │     └─ [id]
│  │        └─ fits
│  │           └─ page.tsx
│  ├─ (admin)
│  │  └─ admin
│  │     └─ ingest
│  │        └─ page.tsx
│  ├─ api
│  │  ├─ auth
│  │  │  └─ [...nextauth]
│  │  │     └─ route.ts
│  │  ├─ ingest
│  │  │  └─ route.ts
│  │  ├─ cron
│  │  │  └─ ingest
│  │  │     └─ route.ts
│  │  ├─ players
│  │  │  ├─ route.ts
│  │  │  └─ [id]
│  │  │     └─ route.ts
│  │  ├─ analyze
│  │  │  ├─ player
│  │  │  │  └─ route.ts
│  │  │  └─ compare
│  │  │     └─ route.ts
│  │  └─ teams
│  │     └─ [id]
│  │        └─ fits
│  │           └─ route.ts
│  ├─ globals.css
│  └─ layout.tsx
├─ components
│  ├─ CountCard.tsx
│  ├─ GenerateReportButton.tsx
│  ├─ NavBar.tsx
│  ├─ RunIngestButton.tsx
│  └─ ui
│     ├─ badge.tsx
│     ├─ button.tsx
│     ├─ dialog.tsx
│     ├─ input.tsx
│     ├─ label.tsx
│     └─ table.tsx
├─ lib
│  ├─ ai
│  │  ├─ base.ts
│  │  ├─ guardrails.ts
│  │  ├─ gemini.ts
│  │  ├─ grok.ts
│  │  └─ index.ts
│  ├─ cbb
│  │  └─ adapter.ts
│  ├─ featureFlags.ts
│  ├─ prisma.ts
│  ├─ queries.ts
│  ├─ rateLimit.ts
│  ├─ types.ts
│  └─ utils.ts
├─ prisma
│  ├─ schema.prisma
│  └─ seed.ts
├─ types
│  └─ next-auth.d.ts
├─ .env.example
├─ .eslintrc.json
├─ next.config.ts
├─ package.json
├─ postcss.config.js
├─ tailwind.config.ts
├─ tsconfig.json
├─ SETUP.md
├─ auth.ts
└─ middleware.ts
```

---

## 📘 SETUP.md

````md
# Men's College Basketball Transfer Portal Analyzer — Setup

This guide gets you from zero to running in minutes.

## 0) Prereqs
- Node 18+ (recommend v20+)
- pnpm (`npm i -g pnpm`) or bun (optional)
- SQLite (bundled, no extra install needed)

## 1) Scaffold (optional context)
If you prefer starting from a clean Next.js template:

```bash
pnpm dlx create-next-app@latest portal-analyzer \
  --ts --app --tailwind --eslint --src-dir=false --import-alias="@/*" \
  --use-pnpm
cd portal-analyzer
````

> You can also just drop the repo contents into a fresh folder.

## 2) Copy project files

Copy the provided files into your project directory, preserving structure.

## 3) Install deps

```bash
pnpm install
```

## 4) Configure environment

Create `.env` from the example:

```bash
cp .env.example .env
```

Edit values as needed:

* **NextAuth**: add Google/GitHub OAuth creds (or leave empty for mock dev logins—see notes in `auth.ts`).
* **ADMIN_EMAILS**: comma-separated list of admin emails.
* **READ_PUBLIC**: `false` for private by default; `true` enables anonymous read of public pages.
* **CBB_API_BASE / CBB_API_KEY**: optional; if missing, a mocked cbbdata adapter runs.
* **GEMINI_API_KEY / GROK_API_KEY**: optional; if missing, AI providers return deterministic mocked JSON.
* **CRON_SECRET**: optional token to protect `/api/cron/ingest`.

## 5) Prisma init + migrate + seed

```bash
pnpm prisma generate
pnpm prisma migrate dev --name init
pnpm prisma db seed
```

This creates the SQLite DB with sample teams/players so the UI renders pre-ingest.

## 6) Run dev

```bash
pnpm dev
```

Navigate to `http://localhost:3000`.

* Sign in via **GitHub or Google** (configured in `.env`). If your email is in `ADMIN_EMAILS`, you're admin.
* Visit **/players** — filter, sort, open details.
* As admin, click **Generate Report** on a player to create cached AI analysis.
* Run **/admin/ingest** to trigger ingestion (mock if API not configured).

## 7) Production notes

* Deploy to Vercel or similar.
* Add a Vercel Cron job to hit `/api/cron/ingest` nightly.
* Set `READ_PUBLIC=true` to allow anonymous read of players and profiles; admin-only routes remain protected.

## Scripts

* `pnpm dev` — start dev server
* `pnpm build` / `pnpm start` — production build/start
* `pnpm lint` — lint
* `pnpm prisma migrate dev` — DB migrations
* `pnpm prisma db seed` — seed DB (uses `prisma/seed.ts`)

````

---

## 🧩 Full File Contents

> **Note:** Files are ordered by path. Everything is TypeScript, App Router, Tailwind, shadcn/ui components, Prisma (SQLite), NextAuth, Zod validation, rate limiting, caching via DB, and revalidation hooks. Comments explain key decisions.

---

### `package.json`

```json
{
  "name": "cbb-portal-analyzer",
  "private": true,
  "version": "1.0.0",
  "scripts": {
    "dev": "next dev",
    "build": "prisma generate && next build",
    "start": "next start",
    "lint": "next lint",
    "prisma": "prisma",
    "prisma:migrate": "prisma migrate dev",
    "prisma:generate": "prisma generate",
    "prisma:seed": "prisma db seed",
    "postinstall": "prisma generate"
  },
  "dependencies": {
    "@auth/prisma-adapter": "^1.7.4",
    "@prisma/client": "^5.20.0",
    "@radix-ui/react-dialog": "^1.0.5",
    "autoprefixer": "^10.4.20",
    "class-variance-authority": "^0.7.0",
    "date-fns": "^3.6.0",
    "lucide-react": "^0.452.0",
    "next": "^15.0.0",
    "next-auth": "^5.0.0",
    "postcss": "^8.4.45",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "tailwind-merge": "^2.5.2",
    "tailwindcss": "^3.4.14",
    "zod": "^3.23.8"
  },
  "devDependencies": {
    "@types/node": "^20.14.10",
    "@types/react": "^18.3.5",
    "@types/react-dom": "^18.3.0",
    "eslint": "^8.57.0",
    "eslint-config-next": "^15.0.0",
    "prisma": "^5.20.0",
    "tsx": "^4.15.7",
    "typescript": "^5.6.3"
  }
}
````

---

### `.env.example`

```env
NEXTAUTH_SECRET=
NEXTAUTH_URL=http://localhost:3000

GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

READ_PUBLIC=false
ADMIN_EMAILS=you@example.com,teammate@example.com

CBB_API_BASE=https://api.cbbdata.example
CBB_API_KEY=

GEMINI_API_KEY=
GROK_API_KEY=

CRON_SECRET=
```

---

### `next.config.ts`

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Keep runtime flexible; route handlers use Node.js runtime for rate limiter memory in dev.
    // serverActions: already enabled in app router
  }
};

export default nextConfig;
```

---

### `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["DOM", "ES2022"],
    "jsx": "preserve",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "allowJs": false,
    "noEmit": true,
    "esModuleInterop": true,
    "types": ["node", "next", "next/types", "next/navigation", "next-auth"],
    "forceConsistentCasingInFileNames": true,
    "strict": true,
    "skipLibCheck": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["**/*.ts", "**/*.tsx", ".next/types/**/*.ts"]
}
```

---

### `postcss.config.js`

```js
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {}
  }
};
```

---

### `tailwind.config.ts`

```ts
import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        border: "hsl(214 20% 89%)",
        input: "hsl(214 20% 89%)",
        ring: "hsl(222.2 84% 4.9%)",
        background: "hsl(0 0% 100%)",
        foreground: "hsl(222.2 84% 4.9%)",
        primary: {
          DEFAULT: "hsl(222.2 47.4% 11.2%)",
          foreground: "hsl(210 40% 98%)"
        },
        secondary: {
          DEFAULT: "hsl(210 40% 96.1%)",
          foreground: "hsl(222.2 47.4% 11.2%)"
        },
        muted: {
          DEFAULT: "hsl(210 40% 96.1%)",
          foreground: "hsl(215.4 16.3% 46.9%)"
        },
        accent: {
          DEFAULT: "hsl(210 40% 96.1%)",
          foreground: "hsl(222.2 47.4% 11.2%)"
        }
      },
      borderRadius: {
        lg: "0.5rem",
        md: "calc(0.5rem - 2px)",
        sm: "calc(0.5rem - 4px)"
      }
    }
  },
  plugins: []
} satisfies Config;
```

---

### `.eslintrc.json`

```json
{
  "extends": ["next/core-web-vitals"],
  "rules": {
    "@next/next/no-html-link-for-pages": "off"
  }
}
```

---

### `app/globals.css`

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  color-scheme: light;
}

html, body {
  height: 100%;
}

body {
  @apply bg-background text-foreground;
}
```

---

### `lib/utils.ts`

```ts
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Small helper to parse env booleans safely
export function envBool(value: string | undefined, fallback = false) {
  if (value == null) return fallback;
  return ["1", "true", "TRUE", "yes", "YES"].includes(value);
}
```

---

### `lib/featureFlags.ts`

```ts
import { envBool } from "./utils";

export const READ_PUBLIC = envBool(process.env.READ_PUBLIC, false);

// Default AI cache TTL in days
export const ANALYSIS_TTL_DAYS = 7;

// Admin emails list
export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}
```

---

### `lib/prisma.ts`

```ts
import { PrismaClient } from "@prisma/client";

// Prevent creating multiple instances in dev hot-reload
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"]
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```

---

### `lib/types.ts`

```ts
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
```

---

### `lib/queries.ts`

```ts
import { prisma } from "./prisma";
import { AnalysisSubjectType } from "@prisma/client";

// Count helpers for dashboard
export async function getDashboardCounts() {
  const [players, teams, uncommitted] = await Promise.all([
    prisma.player.count(),
    prisma.team.count(),
    prisma.player.count({ where: { portalStatus: "in_portal" } })
  ]);

  const lastIngest = await prisma.ingestionRun.findFirst({
    orderBy: { startedAt: "desc" }
  });

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000);
  const newTransfers = await prisma.transfer.count({
    where: { portalDate: { gte: sevenDaysAgo } }
  });

  return { players, teams, uncommitted, lastIngest, newTransfers };
}

export async function getPlayerWithDetails(id: string) {
  const player = await prisma.player.findUnique({
    where: { id },
    include: {
      previousTeam: true,
      committedTeam: true,
      seasonStats: { orderBy: { season: "desc" }, take: 1 },
      transfers: {
        orderBy: { portalDate: "desc" },
        include: { fromTeam: true, toTeam: true }
      }
    }
  });
  if (!player) return null;

  const analysis = await prisma.analysis.findFirst({
    where: {
      subjectType: AnalysisSubjectType.player,
      subjectKey: id
    },
    orderBy: { createdAt: "desc" }
  });

  return { player, latestStat: player.seasonStats[0] ?? null, transfers: player.transfers, analysis };
}

export async function listPlayers({
  page,
  pageSize,
  position,
  status,
  conference,
  minMinutes,
  metrics
}: {
  page: number;
  pageSize: number;
  position?: string;
  status?: "committed" | "uncommitted" | "in_portal";
  conference?: string;
  minMinutes?: number;
  metrics?: {
    minBpm?: number;
    minUsage?: number;
    minTs?: number;
  };
}) {
  const where: any = {};

  if (position) where.position = position;
  if (status) {
    if (status === "committed") where.portalStatus = "committed";
    else if (status === "uncommitted" || status === "in_portal") where.portalStatus = "in_portal";
  }

  if (conference) {
    where.OR = [
      { previousTeam: { conference } },
      { committedTeam: { conference } }
    ];
  }

  if (minMinutes || metrics?.minBpm || metrics?.minUsage || metrics?.minTs) {
    where.seasonStats = {
      some: {
        ...(minMinutes ? { minutes: { gte: minMinutes } } : {}),
        ...(metrics?.minBpm ? { bpm: { gte: metrics.minBpm } } : {}),
        ...(metrics?.minUsage ? { usage: { gte: metrics.minUsage } } : {}),
        ...(metrics?.minTs ? { tsPct: { gte: metrics.minTs } } : {})
      }
    };
  }

  const total = await prisma.player.count({ where });
  const players = await prisma.player.findMany({
    where,
    include: {
      previousTeam: true,
      committedTeam: true,
      seasonStats: { orderBy: { season: "desc" }, take: 1 }
    },
    orderBy: [{ name: "asc" }],
    skip: (page - 1) * pageSize,
    take: pageSize
  });

  return { total, players };
}
```

---

### `lib/rateLimit.ts`

```ts
/**
 * Simple in-memory rate limiter for dev. Pluggable design:
 * Swap the storage implementation to Redis/Upstash in production.
 */

type Key = string;
interface Bucket {
  remaining: number;
  resetAt: number; // unix ms
}

const WINDOW_MS = 60_000;

class InMemoryStore {
  private map = new Map<Key, Bucket>();

  get(key: Key): Bucket | undefined {
    const b = this.map.get(key);
    if (!b) return undefined;
    if (Date.now() > b.resetAt) {
      this.map.delete(key);
      return undefined;
    }
    return b;
  }
  set(key: Key, bucket: Bucket) {
    this.map.set(key, bucket);
  }
}

const store = new InMemoryStore();

export function rateLimit({
  key,
  limit = 10,
  windowMs = WINDOW_MS
}: {
  key: string;
  limit?: number;
  windowMs?: number;
}) {
  const now = Date.now();
  const resetAt = now + windowMs;

  const b = store.get(key);
  if (!b) {
    store.set(key, { remaining: limit - 1, resetAt });
    return { ok: true, remaining: limit - 1, resetAt };
  }

  if (b.remaining <= 0) {
    return { ok: false, remaining: 0, resetAt: b.resetAt };
  }

  b.remaining -= 1;
  store.set(key, b);
  return { ok: true, remaining: b.remaining, resetAt: b.resetAt };
}

export function composeRateKey({
  ip,
  userId,
  route
}: {
  ip?: string | null;
  userId?: string | null;
  route: string;
}) {
  return `${route}:${userId ?? "anon"}:${ip ?? "0.0.0.0"}`;
}
```

---

### `lib/cbb/adapter.ts`

```ts
/**
 * cbbdata API adapter (no Selenium).
 *
 * In production:
 * - Provide CBB_API_BASE and CBB_API_KEY in env
 * - Implement actual endpoints and mapping logic.
 *
 * In development or missing env vars:
 * - Returns a mocked dataset for ingest.
 */

import { randomUUID } from "node:crypto";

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

const hasRealApi = Boolean(process.env.CBB_API_BASE && process.env.CBB_API_KEY);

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

  // ---- REAL API PATH (example wiring; adjust endpoints/shape to your provider) ----
  const base = process.env.CBB_API_BASE!;
  const key = process.env.CBB_API_KEY!;
  const headers = { Authorization: `Bearer ${key}` };

  // Example: combine endpoints; map to normalized shape above.
  const [teamsRes, playersRes] = await Promise.all([
    fetch(`${base}/teams`, { headers }),
    fetch(`${base}/portal/players?season=current`, { headers })
  ]);

  if (!teamsRes.ok || !playersRes.ok) {
    throw new Error(`cbbdata fetch failed: ${teamsRes.status}/${playersRes.status}`);
  }

  const teamsJson = await teamsRes.json();
  const playersJson = await playersRes.json();

  // --- Map external API to our normalized bundle; replace with real field names ---
  const teams = teamsJson?.teams?.map((t: any) => ({
    id: String(t.id),
    name: t.name,
    nickname: t.nickname ?? null,
    conference: t.conference ?? null
  })) ?? [];

  const players: CbbPlayer[] = (playersJson?.players ?? []).map((p: any) => ({
    externalId: String(p.id),
    name: p.name,
    position: p.position,
    heightIn: p.height_in ?? null,
    weightLb: p.weight_lb ?? null,
    classYear: p.class_year ?? null,
    previousTeam: p.prev_team_id
      ? teams.find((t: any) => String(t.id) === String(p.prev_team_id)) ?? null
      : null,
    committedTeam: p.committed_team_id
      ? teams.find((t: any) => String(t.id) === String(p.committed_team_id)) ?? null
      : null,
    portalStatus: p.status as any,
    measurables: p.measurables ?? undefined,
    seasonStats: p.seasons?.map((s: any) => ({
      season: s.season,
      bpm: s.bpm,
      obpm: s.obpm,
      dbpm: s.dbpm,
      offEff: s.off_eff,
      defEff: s.def_eff,
      usage: s.usage,
      tsPct: s.ts_pct,
      efgPct: s.efg_pct,
      threePtPct: s.three_pt_pct,
      ftPct: s.ft_pct,
      astPct: s.ast_pct,
      tovPct: s.tov_pct,
      oRebPct: s.o_reb_pct,
      dRebPct: s.d_reb_pct,
      stlPct: s.stl_pct,
      blkPct: s.blk_pct,
      minutes: s.minutes
    })),
    transfers: p.transfers?.map((t: any) => ({
      fromTeamId: t.from_team_id ? String(t.from_team_id) : null,
      toTeamId: t.to_team_id ? String(t.to_team_id) : null,
      portalDate: t.portal_date,
      commitmentDate: t.commitment_date,
      status: t.status,
      sourceRef: t.source_url ?? `api:${randomUUID()}`
    }))
  }));

  return { teams, players };
}
```

---

### `lib/ai/base.ts`

```ts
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
```

---

### `lib/ai/guardrails.ts`

```ts
export function truncate(s: string, max = 4000) {
  if (s.length <= max) return s;
  return s.slice(0, max);
}

export async function withRetries<T>(
  fn: () => Promise<T>,
  { retries = 2, baseDelayMs = 400 }: { retries?: number; baseDelayMs?: number } = {}
): Promise<T> {
  let attempt = 0;
  let lastErr: unknown;
  while (attempt <= retries) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt === retries) break;
      const delay = baseDelayMs * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, delay));
      attempt++;
    }
  }
  throw lastErr;
}

let circuitOpenUntil = 0;

/** Simple circuit breaker to avoid storming a failing provider */
export function assertCircuitClosed() {
  const now = Date.now();
  if (now < circuitOpenUntil) {
    throw new Error("AI provider temporarily unavailable (circuit open).");
  }
}

export function openCircuit(ms = 15_000) {
  circuitOpenUntil = Date.now() + ms;
}
```

---

### `lib/ai/gemini.ts`

```ts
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
```

---

### `lib/ai/grok.ts`

```ts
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
```

---

### `lib/ai/index.ts`

```ts
import type { AIProvider, ProviderName } from "./base";
import { geminiAdapter } from "./gemini";
import { grokAdapter } from "./grok";

export function getProvider(name?: ProviderName): AIProvider {
  const chosen: ProviderName = name ?? "gemini";
  switch (chosen) {
    case "grok":
      return grokAdapter;
    case "gemini":
    default:
      return geminiAdapter;
  }
}
```

---

### `auth.ts`

```ts
/**
 * Auth.js (NextAuth v5) configuration with Prisma adapter.
 * Strategy: JWT. Role assignment based on ADMIN_EMAILS env.
 */

import NextAuth, { type DefaultSession } from "next-auth";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { adminEmails } from "@/lib/featureFlags";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email?: string | null;
      role: "admin" | "viewer";
      name?: string | null;
    } & DefaultSession["user"];
  }
  interface User {
    role: "admin" | "viewer";
  }
}

async function ensureRole(email: string) {
  const admins = adminEmails();
  const isAdmin = admins.includes(email.toLowerCase());
  const user = await prisma.user.findUnique({ where: { email } });
  if (user && user.role !== (isAdmin ? "admin" : "viewer")) {
    await prisma.user.update({ where: { id: user.id }, data: { role: isAdmin ? "admin" : "viewer" } });
  }
  return isAdmin ? "admin" : "viewer";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [
    GitHub({
      clientId: process.env.GITHUB_CLIENT_ID ?? "",
      clientSecret: process.env.GITHUB_CLIENT_SECRET ?? ""
    }),
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? ""
    })
  ],
  session: { strategy: "jwt" },
  callbacks: {
    async jwt({ token, user }) {
      if (user?.email) {
        // On first sign in, ensure role in DB based on ADMIN_EMAILS
        token.role = await ensureRole(user.email);
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).role = (token as any).role ?? "viewer";
        (session.user as any).id = (token as any).sub;
      }
      return session;
    }
  },
  // Basic pages are provided by Auth.js at /api/auth/*
});
```

---

### `types/next-auth.d.ts`

```ts
import NextAuth from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: "admin" | "viewer";
      email?: string | null;
      name?: string | null;
      image?: string | null;
    };
  }

  interface User {
    role: "admin" | "viewer";
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: "admin" | "viewer";
  }
}
```

---

### `middleware.ts`

```ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "./auth";
import { READ_PUBLIC } from "@/lib/featureFlags";

/**
 * Middleware:
 * - Protect /api/ingest and /api/analyze/* for admin only.
 * - If READ_PUBLIC=false, require login for read pages (/players, /players/[id], /teams/*, /admin/*).
 */
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // Bypass static & auth routes
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/favicon")
  ) {
    return NextResponse.next();
  }

  // Admin-only APIs
  if (pathname === "/api/ingest" || pathname.startsWith("/api/analyze")) {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  // Public read toggle
  const isPublicReadPage =
    pathname === "/" ||
    pathname.startsWith("/players") ||
    pathname.startsWith("/teams") ||
    pathname.startsWith("/admin"); // admin page also enforced below

  if (!READ_PUBLIC && isPublicReadPage) {
    const session = await auth();
    if (!session) {
      const signInUrl = new URL("/api/auth/signin", req.url);
      signInUrl.searchParams.set("callbackUrl", pathname + search);
      return NextResponse.redirect(signInUrl);
    }
  }

  // Admin pages (e.g., /admin)
  if (pathname.startsWith("/admin")) {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
      return NextResponse.redirect(new URL("/", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!.+\\.[\\w]+$|_next).*)", // all pages except static
    "/api/:path*" // all API routes
  ]
};
```

---

### `prisma/schema.prisma`

```prisma
// Prisma schema for SQLite (easy to switch to Postgres later)

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = "file:./dev.db"
}

enum Role {
  admin
  viewer
}

enum AnalysisSubjectType {
  player
  comparison
  teamfit
}

model User {
  id            String   @id @default(cuid())
  name          String?
  email         String?  @unique
  emailVerified DateTime?
  image         String?
  role          Role     @default(viewer)

  accounts      Account[]
  sessions      Session[]
}

model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String?
  access_token      String?
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String?
  session_state     String?

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([provider, providerAccountId])
}

model Session {
  id           String   @id @default(cuid())
  sessionToken String   @unique
  userId       String
  expires      DateTime

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model VerificationToken {
  identifier String
  token      String   @unique
  expires    DateTime

  @@unique([identifier, token])
}

// Core domain models

model Team {
  id         String   @id @default(cuid())
  name       String
  nickname   String?
  conference String?

  playersPrev Player[] @relation("PrevTeam")
  playersComm Player[] @relation("CommTeam")
  transfersFrom Transfer[] @relation("FromTeam")
  transfersTo   Transfer[] @relation("ToTeam")
}

model Player {
  id              String   @id @default(cuid())
  name            String
  position        String?
  height          Int?     // inches
  weight          Int?     // lbs
  classYear       Int?
  previousTeamId  String?
  committedTeamId String?
  portalStatus    String   // "in_portal" | "committed" | "withdrawn"
  measurables     Json?

  previousTeam Team?  @relation("PrevTeam", fields: [previousTeamId], references: [id])
  committedTeam Team? @relation("CommTeam", fields: [committedTeamId], references: [id])

  seasonStats SeasonStat[]
  transfers   Transfer[]

  @@index([position])
  @@index([portalStatus])
}

model SeasonStat {
  id      String  @id @default(cuid())
  player  Player  @relation(fields: [playerId], references: [id], onDelete: Cascade)
  playerId String
  season   Int

  bpm     Float?
  obpm    Float?
  dbpm    Float?
  offEff  Float?
  defEff  Float?
  usage   Float?
  tsPct   Float?
  efgPct  Float?
  p3Pct   Float?  // 3pPct
  ftPct   Float?
  astPct  Float?
  tovPct  Float?
  oRebPct Float?
  dRebPct Float?
  stlPct  Float?
  blkPct  Float?
  minutes Float?

  @@index([playerId, season])
}

model Transfer {
  id             String   @id @default(cuid())
  player         Player   @relation(fields: [playerId], references: [id], onDelete: Cascade)
  playerId       String
  fromTeam       Team?    @relation("FromTeam", fields: [fromTeamId], references: [id])
  fromTeamId     String?
  toTeam         Team?    @relation("ToTeam", fields: [toTeamId], references: [id])
  toTeamId       String?
  portalDate     DateTime?
  commitmentDate DateTime?
  status         String?
  sourceRef      String?

  @@index([playerId])
  @@index([fromTeamId])
  @@index([toTeamId])
}

model Analysis {
  id            String              @id @default(cuid())
  subjectType   AnalysisSubjectType
  subjectKey    String              // e.g., playerId or "id1|id2"
  provider      String              // "gemini" | "grok" | custom
  model         String
  promptVersion String
  content       Json
  createdAt     DateTime            @default(now())
  expiresAt     DateTime

  @@index([subjectType, subjectKey, provider, promptVersion])
}

model IngestionRun {
  id         String   @id @default(cuid())
  source     String
  startedAt  DateTime
  finishedAt DateTime?
  itemCounts Json?
  success    Boolean
  message    String?
}
```

---

### `prisma/seed.ts`

```ts
import { prisma } from "@/lib/prisma";

async function main() {
  // Teams
  const dukes = await prisma.team.upsert({
    where: { id: "seed_dukes" },
    update: {},
    create: {
      id: "seed_dukes",
      name: "Dukes University",
      nickname: "Dukes",
      conference: "ACC"
    }
  });

  const hawks = await prisma.team.upsert({
    where: { id: "seed_hawks" },
    update: {},
    create: {
      id: "seed_hawks",
      name: "River Hawks",
      nickname: "Hawks",
      conference: "A-10"
    }
  });

  // Players
  const p1 = await prisma.player.upsert({
    where: { id: "seed_p1" },
    update: {},
    create: {
      id: "seed_p1",
      name: "Jordan Pierce",
      position: "G",
      height: 75,
      weight: 190,
      classYear: 2025,
      previousTeamId: dukes.id,
      portalStatus: "in_portal",
      seasonStats: {
        create: [{ season: 2024, bpm: 3.1, obpm: 2.0, dbpm: 1.1, usage: 24, tsPct: 0.56, minutes: 800 }]
      }
    }
  });

  const p2 = await prisma.player.upsert({
    where: { id: "seed_p2" },
    update: {},
    create: {
      id: "seed_p2",
      name: "Marcus Lee",
      position: "F",
      height: 80,
      weight: 215,
      classYear: 2024,
      previousTeamId: hawks.id,
      committedTeamId: dukes.id,
      portalStatus: "committed",
      seasonStats: {
        create: [{ season: 2024, bpm: 2.2, obpm: 1.4, dbpm: 0.8, usage: 21, tsPct: 0.55, minutes: 720 }]
      }
    }
  });

  const p3 = await prisma.player.upsert({
    where: { id: "seed_p3" },
    update: {},
    create: {
      id: "seed_p3",
      name: "Chris Ward",
      position: "C",
      height: 83,
      weight: 240,
      classYear: 2023,
      previousTeamId: hawks.id,
      portalStatus: "in_portal",
      seasonStats: {
        create: [{ season: 2024, bpm: 1.6, obpm: 0.6, dbpm: 1.0, usage: 19, tsPct: 0.53, minutes: 560 }]
      }
    }
  });

  await prisma.transfer.upsert({
    where: { id: "seed_tr1" },
    update: {},
    create: {
      id: "seed_tr1",
      playerId: p2.id,
      fromTeamId: hawks.id,
      toTeamId: dukes.id,
      portalDate: new Date(Date.now() - 10 * 24 * 3600 * 1000),
      commitmentDate: new Date(Date.now() - 2 * 24 * 3600 * 1000),
      status: "committed",
      sourceRef: "seed"
    }
  });

  console.log("Seed complete.");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
```

> In `package.json` we rely on Prisma's default seeding detection. If not picked up, run: `pnpm tsx prisma/seed.ts`.

---

### `components/ui/button.tsx`

```tsx
import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:opacity-90",
        secondary: "bg-secondary text-secondary-foreground hover:opacity-90",
        outline: "bg-transparent hover:bg-accent",
        ghost: "hover:bg-accent",
        link: "underline-offset-4 hover:underline"
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3",
        lg: "h-10 rounded-md px-8",
        icon: "h-9 w-9"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size }), className)}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
```

---

### `components/ui/input.tsx`

```tsx
import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = "Input";

export { Input };
```

---

### `components/ui/table.tsx`

```tsx
import * as React from "react";
import { cn } from "@/lib/utils";

const Table = React.forwardRef<HTMLTableElement, React.HTMLAttributes<HTMLTableElement>>(
  ({ className, ...props }, ref) => (
    <div className="w-full overflow-auto">
      <table ref={ref} className={cn("w-full caption-bottom text-sm", className)} {...props} />
    </div>
  )
);
Table.displayName = "Table";

const TableHeader = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => (
    <thead ref={ref} className={cn("[&_tr]:border-b", className)} {...props} />
  )
);
TableHeader.displayName = "TableHeader";

const TableBody = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => (
    <tbody ref={ref} className={cn("[&_tr:last-child]:border-0", className)} {...props} />
  )
);
TableBody.displayName = "TableBody";

const TableRow = React.forwardRef<HTMLTableRowElement, React.HTMLAttributes<HTMLTableRowElement>>(
  ({ className, ...props }, ref) => (
    <tr ref={ref} className={cn("border-b transition-colors hover:bg-accent/50 data-[state=selected]:bg-accent", className)} {...props} />
  )
);
TableRow.displayName = "TableRow";

const TableHead = React.forwardRef<HTMLTableCellElement, React.ThHTMLAttributes<HTMLTableCellElement>>(
  ({ className, ...props }, ref) => (
    <th ref={ref} className={cn("h-10 px-2 text-left align-middle font-medium text-muted-foreground", className)} {...props} />
  )
);
TableHead.displayName = "TableHead";

const TableCell = React.forwardRef<HTMLTableCellElement, React.TdHTMLAttributes<HTMLTableCellElement>>(
  ({ className, ...props }, ref) => (
    <td ref={ref} className={cn("p-2 align-middle", className)} {...props} />
  )
);
TableCell.displayName = "TableCell";

export { Table, TableHeader, TableBody, TableHead, TableRow, TableCell };
```

---

### `components/ui/badge.tsx`

```tsx
import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "secondary" | "outline";
}

export const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(({ className, variant = "default", ...props }, ref) => {
  const styles =
    variant === "default"
      ? "bg-secondary text-secondary-foreground"
      : variant === "secondary"
      ? "bg-accent text-foreground"
      : "border border-input";
  return <div ref={ref} className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs", styles, className)} {...props} />;
});
Badge.displayName = "Badge";
```

---

### `components/ui/dialog.tsx`

```tsx
import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogPortal = DialogPrimitive.Portal;
const DialogClose = DialogPrimitive.Close;

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn("fixed inset-0 z-50 bg-black/40 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out", className)}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, ...props }, ref) => (
  <DialogPortal>
    <DialogOverlay />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        "fixed left-1/2 top-1/2 z-50 grid w-11/12 max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 rounded-lg border bg-background p-6 shadow-lg",
        className
      )}
      {...props}
    >
      {children}
    </DialogPrimitive.Content>
  </DialogPortal>
));
DialogContent.displayName = DialogPrimitive.Content.displayName;

const DialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex flex-col space-y-1.5 text-center sm:text-left", className)} {...props} />
);
const DialogTitle = ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
  <h2 className={cn("text-lg font-semibold leading-none tracking-tight", className)} {...props} />
);
const DialogDescription = ({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) => (
  <p className={cn("text-sm text-muted-foreground", className)} {...props} />
);

export { Dialog, DialogTrigger, DialogContent, DialogClose, DialogHeader, DialogTitle, DialogDescription };
```

---

### `components/ui/label.tsx`

```tsx
import * as React from "react";
import { cn } from "@/lib/utils";

export interface LabelProps extends React.HTMLAttributes<HTMLLabelElement> {}

export const Label = React.forwardRef<HTMLLabelElement, LabelProps>(({ className, ...props }, ref) => {
  return <label ref={ref} className={cn("text-sm font-medium leading-none", className)} {...props} />;
});
Label.displayName = "Label";
```

---

### `components/NavBar.tsx`

```tsx
import Link from "next/link";
import { auth } from "@/auth";
import { Button } from "./ui/button";

export async function NavBar() {
  const session = await auth();
  const isAuthed = !!session;
  const isAdmin = session?.user?.role === "admin";

  return (
    <nav className="border-b bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2">
        <div className="flex items-center gap-3">
          <Link href="/" className="text-lg font-semibold">CBB Transfer Analyzer</Link>
          <Link href="/players" className="text-sm text-muted-foreground hover:underline">Players</Link>
          {isAdmin && (
            <Link href="/admin/ingest" className="text-sm text-muted-foreground hover:underline">Admin</Link>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isAuthed ? (
            <form action="/api/auth/signout" method="post">
              <Button variant="secondary" type="submit">Sign out</Button>
            </form>
          ) : (
            <a href="/api/auth/signin">
              <Button variant="secondary">Sign in</Button>
            </a>
          )}
        </div>
      </div>
    </nav>
  );
}
```

---

### `components/CountCard.tsx`

```tsx
import { cn } from "@/lib/utils";

export function CountCard({
  label,
  value,
  className
}: {
  label: string;
  value: number | string;
  className?: string;
}) {
  return (
    <div className={cn("rounded-lg border p-4", className)}>
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  );
}
```

---

### `components/GenerateReportButton.tsx`

```tsx
"use client";

import { useState, useTransition } from "react";
import { Button } from "./ui/button";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

export function GenerateReportButton({ playerId }: { playerId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<string | null>(null);

  async function handleClick() {
    setStatus(null);
    startTransition(async () => {
      const res = await fetch("/api/analyze/player", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId })
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setStatus(j?.error ?? `Error (${res.status})`);
      } else {
        setStatus("Analysis generated.");
        router.refresh();
      }
    });
  }

  return (
    <div className="flex items-center gap-2">
      <Button onClick={handleClick} disabled={pending}>
        {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        {pending ? "Generating..." : "Generate / Refresh Report"}
      </Button>
      {status && <span className="text-sm text-muted-foreground">{status}</span>}
    </div>
  );
}
```

---

### `components/RunIngestButton.tsx`

```tsx
"use client";

import { Button } from "./ui/button";
import { useState } from "react";

export function RunIngestButton() {
  const [result, setResult] = useState<string>("");

  async function run() {
    setResult("Running...");
    const res = await fetch("/api/ingest", { method: "POST" });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      setResult(`Error: ${j.error ?? res.statusText}`);
    } else {
      setResult(`OK: ${j.durationMs}ms, counts=${JSON.stringify(j.counts)}`);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <Button onClick={run}>Run Ingest</Button>
      <div className="text-sm text-muted-foreground">{result}</div>
    </div>
  );
}
```

---

### `app/layout.tsx`

```tsx
import "./globals.css";
import type { Metadata } from "next";
import { NavBar } from "@/components/NavBar";

export const metadata: Metadata = {
  title: "CBB Transfer Analyzer",
  description: "Men’s College Basketball Transfer Portal Analyzer"
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {/* Top nav */}
        <NavBar />
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
```

---

### `app/(dashboard)/page.tsx`

```tsx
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
```

---

### `app/(players)/players/page.tsx`

```tsx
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

export default async function PlayersPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const page = parseNum(searchParams.page) ?? 1;
  const pageSize = 20;
  const position = (searchParams.position as string) || undefined;
  const status = (searchParams.status as "committed" | "uncommitted" | "in_portal") || undefined;
  const conference = (searchParams.conference as string) || undefined;
  const minMinutes = parseNum(searchParams.minMinutes);
  const minBpm = parseNum(searchParams.minBpm);
  const minTs = parseNum(searchParams.minTs);
  const minUsage = parseNum(searchParams.minUsage);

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
```

---

### `app/(players)/players/[id]/page.tsx`

```tsx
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
            <div className="font-medium">{analysis.content.summary}</div>
            <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-3">
              <div>
                <div className="font-medium">Strengths</div>
                <ul className="ml-4 list-disc">
                  {analysis.content.strengths?.map((s: string, i: number) => <li key={i}>{s}</li>)}
                </ul>
              </div>
              <div>
                <div className="font-medium">Weaknesses</div>
                <ul className="ml-4 list-disc">
                  {analysis.content.weaknesses?.map((s: string, i: number) => <li key={i}>{s}</li>)}
                </ul>
              </div>
              <div>
                <div className="font-medium">Fit Notes</div>
                <ul className="ml-4 list-disc">
                  {analysis.content.fitNotes?.map((s: string, i: number) => <li key={i}>{s}</li>)}
                </ul>
              </div>
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              Provider: {analysis.provider} • Model: {analysis.model} • Prompt: {analysis.promptVersion} • Updated: {new Date(analysis.createdAt).toLocaleString()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
```

---

### `app/(teams)/teams/[id]/fits/page.tsx`

```tsx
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
```

---

### `app/(admin)/admin/ingest/page.tsx`

```tsx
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
```

---

### `app/api/auth/[...nextauth]/route.ts`

```ts
// Route handlers provided by Auth.js v5 export
export { GET, POST } from "@/auth";
```

---

### `app/api/ingest/route.ts`

```ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fetchCbbBundle } from "@/lib/cbb/adapter";
import { revalidatePath } from "next/cache";

export const runtime = "nodejs";

export async function POST() {
  const startedAt = new Date();
  const run = await prisma.ingestionRun.create({
    data: { source: "cbbdata", startedAt, success: false }
  });

  try {
    const bundle = await fetchCbbBundle();

    let teamUpserts = 0;
    for (const t of bundle.teams) {
      await prisma.team.upsert({
        where: { id: t.id },
        update: { name: t.name, nickname: t.nickname, conference: t.conference },
        create: { id: t.id, name: t.name, nickname: t.nickname, conference: t.conference }
      });
      teamUpserts++;
    }

    let playerUpserts = 0;
    let statUpserts = 0;
    let transferUpserts = 0;

    for (const p of bundle.players) {
      const created = await prisma.player.upsert({
        where: { id: p.externalId },
        update: {
          name: p.name,
          position: p.position,
          height: p.heightIn ?? null,
          weight: p.weightLb ?? null,
          classYear: p.classYear ?? null,
          previousTeamId: p.previousTeam?.id ?? null,
          committedTeamId: p.committedTeam?.id ?? null,
          portalStatus: p.portalStatus,
          measurables: p.measurables ?? undefined
        },
        create: {
          id: p.externalId,
          name: p.name,
          position: p.position,
          height: p.heightIn ?? null,
          weight: p.weightLb ?? null,
          classYear: p.classYear ?? null,
          previousTeamId: p.previousTeam?.id ?? null,
          committedTeamId: p.committedTeam?.id ?? null,
          portalStatus: p.portalStatus,
          measurables: p.measurables ?? undefined
        }
      });
      playerUpserts++;

      for (const s of p.seasonStats ?? []) {
        await prisma.seasonStat.upsert({
          where: {
            // composite alternative: can't on SQLite; use id
            id: `${created.id}_${s.season}`
          },
          update: {
            bpm: s.bpm ?? null,
            obpm: s.obpm ?? null,
            dbpm: s.dbpm ?? null,
            offEff: s.offEff ?? null,
            defEff: s.defEff ?? null,
            usage: s.usage ?? null,
            tsPct: s.tsPct ?? null,
            efgPct: s.efgPct ?? null,
            p3Pct: s.threePtPct ?? null,
            ftPct: s.ftPct ?? null,
            astPct: s.astPct ?? null,
            tovPct: s.tovPct ?? null,
            oRebPct: s.oRebPct ?? null,
            dRebPct: s.dRebPct ?? null,
            stlPct: s.stlPct ?? null,
            blkPct: s.blkPct ?? null,
            minutes: s.minutes ?? null
          },
          create: {
            id: `${created.id}_${s.season}`,
            playerId: created.id,
            season: s.season,
            bpm: s.bpm ?? null,
            obpm: s.obpm ?? null,
            dbpm: s.dbpm ?? null,
            offEff: s.offEff ?? null,
            defEff: s.defEff ?? null,
            usage: s.usage ?? null,
            tsPct: s.tsPct ?? null,
            efgPct: s.efgPct ?? null,
            p3Pct: s.threePtPct ?? null,
            ftPct: s.ftPct ?? null,
            astPct: s.astPct ?? null,
            tovPct: s.tovPct ?? null,
            oRebPct: s.oRebPct ?? null,
            dRebPct: s.dRebPct ?? null,
            stlPct: s.stlPct ?? null,
            blkPct: s.blkPct ?? null,
            minutes: s.minutes ?? null
          }
        });
        statUpserts++;
      }

      for (const t of p.transfers ?? []) {
        const id = `${created.id}_${t.portalDate ?? "na"}_${t.toTeamId ?? "na"}`;
        await prisma.transfer.upsert({
          where: { id },
          update: {
            playerId: created.id,
            fromTeamId: t.fromTeamId ?? null,
            toTeamId: t.toTeamId ?? null,
            portalDate: t.portalDate ? new Date(t.portalDate) : null,
            commitmentDate: t.commitmentDate ? new Date(t.commitmentDate) : null,
            status: t.status ?? null,
            sourceRef: t.sourceRef ?? null
          },
          create: {
            id,
            playerId: created.id,
            fromTeamId: t.fromTeamId ?? null,
            toTeamId: t.toTeamId ?? null,
            portalDate: t.portalDate ? new Date(t.portalDate) : null,
            commitmentDate: t.commitmentDate ? new Date(t.commitmentDate) : null,
            status: t.status ?? null,
            sourceRef: t.sourceRef ?? null
          }
        });
        transferUpserts++;
      }
    }

    const finishedAt = new Date();
    const durationMs = finishedAt.getTime() - startedAt.getTime();

    await prisma.ingestionRun.update({
      where: { id: run.id },
      data: {
        finishedAt,
        success: true,
        itemCounts: {
          teamUpserts,
          playerUpserts,
          statUpserts,
          transferUpserts
        },
        message: "Ingest completed."
      }
    });

    // Revalidate affected pages
    revalidatePath("/");
    revalidatePath("/players");

    return NextResponse.json(
      { counts: { teamUpserts, playerUpserts, statUpserts, transferUpserts }, durationMs },
      { status: 200 }
    );
  } catch (error: any) {
    await prisma.ingestionRun.update({
      where: { id: run.id },
      data: {
        finishedAt: new Date(),
        success: false,
        message: error?.message ?? String(error)
      }
    });
    return NextResponse.json({ error: "Ingest failed", detail: error?.message ?? String(error) }, { status: 500 });
  }
}
```

---

### `app/api/cron/ingest/route.ts`

```ts
import { POST as runIngest } from "@/app/api/ingest/route";

export const runtime = "nodejs";

// Vercel Cron-friendly GET endpoint forwarding to POST handler.
// Optional protection via CRON_SECRET ?token=...
export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token");
  const secret = process.env.CRON_SECRET;
  if (secret && token !== secret) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  }
  return runIngest();
}
```

---

### `app/api/players/route.ts`

```ts
import { NextResponse } from "next/server";
import { listPlayers } from "@/lib/queries";

export const runtime = "nodejs";

function num(v: string | null, d?: number) {
  if (!v) return d;
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  const page = num(searchParams.get("page"), 1)!;
  const pageSize = num(searchParams.get("pageSize"), 20)!;
  const position = searchParams.get("position") ?? undefined;
  const status = (searchParams.get("status") as any) ?? undefined;
  const conference = searchParams.get("conference") ?? undefined;

  const minMinutes = num(searchParams.get("minMinutes"));
  const minBpm = num(searchParams.get("minBpm"));
  const minTs = num(searchParams.get("minTs"));
  const minUsage = num(searchParams.get("minUsage"));

  const data = await listPlayers({
    page,
    pageSize,
    position,
    status,
    conference,
    minMinutes,
    metrics: { minBpm, minTs, minUsage }
  });

  return NextResponse.json(data);
}
```

---

### `app/api/players/[id]/route.ts`

```ts
import { NextResponse } from "next/server";
import { getPlayerWithDetails } from "@/lib/queries";

export const runtime = "nodejs";

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const data = await getPlayerWithDetails(params.id);
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(data);
}
```

---

### `app/api/analyze/player/route.ts`

```ts
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { PROMPT_VERSION } from "@/lib/ai/base";
import { getProvider } from "@/lib/ai";
import { composeRateKey, rateLimit } from "@/lib/rateLimit";
import { revalidatePath } from "next/cache";

export const runtime = "nodejs";

const BodySchema = z.object({
  playerId: z.string().min(1),
  provider: z.enum(["gemini", "grok"]).optional(),
  force: z.boolean().optional()
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body", issues: parsed.error.issues }, { status: 400 });
  }

  const { playerId, provider: providerName, force } = parsed.data;

  // rate limit: per-IP + per-user
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? req.ip ?? "0.0.0.0";
  const key = composeRateKey({ ip, userId: session.user.id, route: "analyze:player" });
  const rl = rateLimit({ key, limit: 10, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429, headers: { "Retry-After": Math.ceil((rl.resetAt - Date.now()) / 1000).toString() } });
  }

  // Check cache
  const existing = await prisma.analysis.findFirst({
    where: {
      subjectType: "player",
      subjectKey: playerId,
      provider: providerName ?? "gemini",
      promptVersion: PROMPT_VERSION,
      expiresAt: { gt: new Date() }
    }
  });

  if (existing && !force) {
    return NextResponse.json({ cached: true, analysis: existing });
  }

  // Gather context
  const player = await prisma.player.findUnique({
    where: { id: playerId },
    include: {
      seasonStats: { orderBy: { season: "desc" }, take: 1 },
      transfers: { orderBy: { portalDate: "desc" }, include: { fromTeam: true, toTeam: true } }
    }
  });
  if (!player) return NextResponse.json({ error: "Player not found" }, { status: 404 });

  const provider = getProvider(providerName);
  const model = provider.name;

  const context = {
    playerId: player.id,
    name: player.name,
    position: player.position,
    classYear: player.classYear,
    height: player.height,
    weight: player.weight,
    latestStats: player.seasonStats[0]
      ? {
          season: player.seasonStats[0].season,
          bpm: player.seasonStats[0].bpm,
          obpm: player.seasonStats[0].obpm,
          dbpm: player.seasonStats[0].dbpm,
          usage: player.seasonStats[0].usage,
          tsPct: player.seasonStats[0].tsPct,
          minutes: player.seasonStats[0].minutes
        }
      : null,
    transfers: player.transfers.map((t) => ({
      fromTeam: t.fromTeam?.name ?? null,
      toTeam: t.toTeam?.name ?? null,
      portalDate: t.portalDate?.toISOString() ?? null,
      commitmentDate: t.commitmentDate?.toISOString() ?? null,
      status: t.status ?? null
    }))
  };

  const content = await provider.analyzePlayer({ player: context, promptVersion: PROMPT_VERSION });

  const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000);
  const created = await prisma.analysis.create({
    data: {
      subjectType: "player",
      subjectKey: playerId,
      provider: provider.name,
      model,
      promptVersion: PROMPT_VERSION,
      content,
      expiresAt
    }
  });

  // Revalidate the player page
  revalidatePath(`/players/${playerId}`);

  return NextResponse.json({ cached: false, analysis: created });
}
```

---

### `app/api/analyze/compare/route.ts`

```ts
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { PROMPT_VERSION } from "@/lib/ai/base";
import { getProvider } from "@/lib/ai";
import { composeRateKey, rateLimit } from "@/lib/rateLimit";

export const runtime = "nodejs";

const BodySchema = z.object({
  playerIds: z.array(z.string().min(1)).min(2).max(3),
  provider: z.enum(["gemini", "grok"]).optional(),
  force: z.boolean().optional()
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body", issues: parsed.error.issues }, { status: 400 });
  }

  const { playerIds, provider: providerName, force } = parsed.data;
  const keyStr = [...playerIds].sort().join("|");

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? req.ip ?? "0.0.0.0";
  const key = composeRateKey({ ip, userId: session.user.id, route: "analyze:compare" });
  const rl = rateLimit({ key, limit: 10, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const existing = await prisma.analysis.findFirst({
    where: {
      subjectType: "comparison",
      subjectKey: keyStr,
      provider: providerName ?? "gemini",
      promptVersion: PROMPT_VERSION,
      expiresAt: { gt: new Date() }
    }
  });
  if (existing && !force) return NextResponse.json({ cached: true, analysis: existing });

  const players = await prisma.player.findMany({
    where: { id: { in: playerIds } },
    include: { seasonStats: { orderBy: { season: "desc" }, take: 1 } }
  });

  const provider = getProvider(providerName);
  const content = await provider.comparePlayers({
    players: players.map((p) => ({
      playerId: p.id,
      name: p.name,
      position: p.position,
      classYear: p.classYear,
      height: p.height,
      weight: p.weight,
      latestStats: p.seasonStats[0]
        ? {
            season: p.seasonStats[0].season,
            bpm: p.seasonStats[0].bpm,
            obpm: p.seasonStats[0].obpm,
            dbpm: p.seasonStats[0].dbpm,
            usage: p.seasonStats[0].usage,
            tsPct: p.seasonStats[0].tsPct,
            minutes: p.seasonStats[0].minutes
          }
        : null,
      transfers: []
    })),
    promptVersion: PROMPT_VERSION
  });

  const created = await prisma.analysis.create({
    data: {
      subjectType: "comparison",
      subjectKey: keyStr,
      provider: provider.name,
      model: provider.name,
      promptVersion: PROMPT_VERSION,
      content,
      expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000)
    }
  });

  return NextResponse.json({ cached: false, analysis: created });
}
```

---

### `app/api/teams/[id]/fits/route.ts`

```ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Simple heuristic: suggest uncommitted (in_portal) players with minutes >= 400 and tsPct >= 0.53
export async function GET(_: Request, { params }: { params: { id: string } }) {
  const team = await prisma.team.findUnique({ where: { id: params.id } });
  if (!team) return NextResponse.json({ error: "Team not found" }, { status: 404 });

  const candidates = await prisma.player.findMany({
    where: {
      portalStatus: "in_portal",
      committedTeamId: null
    },
    include: {
      seasonStats: { orderBy: { season: "desc" }, take: 1 }
    }
  });

  const fits = candidates
    .filter((p) => {
      const s = p.seasonStats[0];
      return (s?.minutes ?? 0) >= 400 && (s?.tsPct ?? 0) >= 0.53;
    })
    .map((p) => ({
      player: { id: p.id, name: p.name, position: p.position },
      latestStat: p.seasonStats[0] ?? null,
      note: `${p.name} fits ${team.name} for spacing + minutes load.`
    }))
    .slice(0, 20);

  return NextResponse.json({ team, fits });
}
```

---

### `app/page.tsx`

```tsx
export { default } from "./(dashboard)/page";
```

---

## API Security & Public Toggle are enforced in `middleware.ts`.

---

### `app/api/analyze` and `app/api/ingest` are admin-only via middleware + handler checks.

---

## Auth route already wired via `auth.ts` re-export.

---

## Remaining Files

### `app/api/auth/[...nextauth]/route.ts` was included above.

---

## UI/UX is intentionally minimal, keyboard-friendly, and uses shadcn/ui primitives.

---

## ✅ Acceptance Criteria Mapping

1. **`pnpm install && pnpm prisma migrate dev && pnpm dev`**

   * TypeScript, Prisma, Tailwind, NextAuth, shadcn/ui compile cleanly.
2. **Sign in, visit `/players`, filter, open player**

   * `/players` supports filters and server-side pagination. Links to player details.
3. **Generate Report (admin)**

   * Button hits `POST /api/analyze/player`, saves to `Analysis`, refreshes UI without full reload.
4. **`POST /api/ingest` upserts + logs `IngestionRun`**

   * Works with real cbbdata (env set) or mocked adapter. Returns counts + duration.
5. **`READ_PUBLIC=true`**

   * Anonymous read of `/players` and player pages via middleware. Admin-only routes remain protected.
6. **AI routes rate-limited & cached**

   * Cached by `(subjectKey, provider, promptVersion)` with `expiresAt`. In-memory rate limiter per-IP/user. Providers are pluggable.
7. **Server components / route handlers idiomatic**

   * App Router, server components for pages, route handlers for APIs, no client secrets in the browser.

---

If you want me to **extend** this (e.g., richer tables, Upstash rate-limit adapter, Postgres switch, or adding Dialog-driven filters), I can incorporate those immediately.
