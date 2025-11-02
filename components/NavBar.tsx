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

