"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function TaskControls({ taskId, status }: { taskId: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const action = status === "queued" || status === "running" ? "cancel" : status === "failed" || status === "cancelled" ? "retry" : undefined;
  if (!action) return null;
  async function run() {
    setBusy(true); setError(undefined);
    try {
      const response = await fetch(`/api/agent/tasks/${taskId}/${action}`, { method: "POST" });
      const data = await response.json() as { message?: string };
      if (!response.ok) throw new Error(data.message || `Task ${action} failed.`);
      router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Task action failed."); }
    finally { setBusy(false); }
  }
  return <div className="mt-2"><button type="button" onClick={() => void run()} disabled={busy} className="text-[9px] font-medium capitalize text-[var(--accent)] disabled:opacity-50">{busy ? "Working…" : action}</button>{error ? <p className="mt-1 text-[8px] text-red-200">{error}</p> : null}</div>;
}
