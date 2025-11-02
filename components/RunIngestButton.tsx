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

