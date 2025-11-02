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

