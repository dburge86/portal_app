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
    if (!session || !session.user || session.user.role !== "admin") {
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
    if (!session || !session.user) {
      const signInUrl = new URL("/api/auth/signin", req.url);
      signInUrl.searchParams.set("callbackUrl", pathname + search);
      return NextResponse.redirect(signInUrl);
    }
  }

  // Admin pages (e.g., /admin)
  if (pathname.startsWith("/admin")) {
    const session = await auth();
    if (!session || !session.user || session.user.role !== "admin") {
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

