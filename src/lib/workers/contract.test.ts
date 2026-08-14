import { describe, expect, it } from "vitest";
import { isSafeWorkerJobType, workerPresence } from "./contract";

describe("worker contract", () => {
  it("only accepts the Batch 2 allowlist", () => { expect(isSafeWorkerJobType("system_info")).toBe(true); expect(isSafeWorkerJobType("powershell")).toBe(false); });
  it("derives presence from heartbeat freshness", () => { expect(workerPresence(new Date().toISOString(), false)).toBe("online"); expect(workerPresence(null, false)).toBe("offline"); expect(workerPresence(new Date(Date.now() - 70_000).toISOString(), false)).toBe("stale"); expect(workerPresence(null, true)).toBe("disabled"); });
});
