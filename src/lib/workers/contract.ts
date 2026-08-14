export const SAFE_WORKER_JOB_TYPES = ["ping", "system_info", "echo_test"] as const;
export type SafeWorkerJobType = (typeof SAFE_WORKER_JOB_TYPES)[number];

export function isSafeWorkerJobType(value: unknown): value is SafeWorkerJobType {
  return typeof value === "string" && SAFE_WORKER_JOB_TYPES.includes(value as SafeWorkerJobType);
}

export function workerPresence(lastHeartbeatAt: string | null, disabled: boolean): "online" | "stale" | "offline" | "disabled" {
  if (disabled) return "disabled";
  if (!lastHeartbeatAt) return "offline";
  const seconds = (Date.now() - new Date(lastHeartbeatAt).getTime()) / 1000;
  return seconds < 60 ? "online" : seconds < 120 ? "stale" : "offline";
}
