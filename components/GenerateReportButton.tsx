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

