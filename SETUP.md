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
```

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

