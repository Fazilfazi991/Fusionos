import { execFile } from "node:child_process";
import { promisify } from "node:util";
import os from "node:os";

const exec = promisify(execFile);
const baseUrl = required("FUSION_WORKER_API_URL").replace(/\/$/, "");
const workerId = required("FUSION_WORKER_ID");
const token = required("FUSION_WORKER_TOKEN");
const pollMs = Number(process.env.FUSION_WORKER_POLL_MS ?? "5000");

function required(name: string): string { const value = process.env[name]?.trim(); if (!value) throw new Error(`Missing ${name}`); return value; }
async function version(command: string, args: string[] = ["--version"]): Promise<string | null> { try { const { stdout } = await exec(command, args, { timeout: 4_000, windowsHide: true }); return stdout.trim().split("\n")[0] || null; } catch { return null; } }
async function capabilities() { const checks = await Promise.all([version("node"), version("npm"), version("git"), version("python", ["--version"]), version("docker"), version("chrome", ["--version"])]); return ["node", "npm", "git", "python", "docker", "chrome"].map((capability, index) => ({ capability, version: checks[index] ?? undefined })).filter((item) => item.version); }
async function api(path: string, body?: unknown): Promise<{ job?: { id: string; job_type: string; payload: Record<string, unknown> } | null }> { const response = await fetch(`${baseUrl}${path}`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}`, "x-fusion-worker-id": workerId }, body: body === undefined ? undefined : JSON.stringify(body) }); if (!response.ok) throw new Error(`Worker API ${response.status}: ${await response.text()}`); return response.json() as Promise<{ job?: { id: string; job_type: string; payload: Record<string, unknown> } | null }>; }
async function execute(job: { job_type: string; payload: Record<string, unknown> }) {
  if (job.job_type === "ping") return { success: true, hostname: os.hostname(), timestamp: new Date().toISOString() };
  if (job.job_type === "echo_test") return { success: true, text: String(job.payload.text), timestamp: new Date().toISOString() };
  if (job.job_type === "system_info") return { success: true, hostname: os.hostname(), operatingSystem: `${os.type()} ${os.release()}`, architecture: os.arch(), cpu: os.cpus()[0]?.model ?? "Unknown", ramMb: Math.round(os.totalmem() / 1024 / 1024), nodeVersion: process.version, gitVersion: await version("git"), chromeAvailable: Boolean(await version("chrome", ["--version"]) ?? await version("google-chrome", ["--version"])) };
  throw new Error("Unsupported allowlisted job type");
}
async function register() { await api("/api/worker/register", { hostname: os.hostname(), operatingSystem: `${os.type()} ${os.release()}`, architecture: os.arch(), cpu: os.cpus()[0]?.model, ramMb: Math.round(os.totalmem() / 1024 / 1024), capabilities: await capabilities() }); }
async function tick() { await api("/api/worker/heartbeat"); const { job } = await api("/api/worker/claim"); if (!job) return; await api(`/api/worker/jobs/${job.id}/start`); try { await api(`/api/worker/jobs/${job.id}/complete`, { success: true, result: await execute(job) }); } catch (error) { await api(`/api/worker/jobs/${job.id}/complete`, { success: false, error: { code: "WORKER_EXECUTION_FAILED", message: error instanceof Error ? error.message : "Unknown error" } }); } }
async function main() { await register(); console.log(`Fusion worker ${workerId} connected to ${baseUrl}`); setInterval(() => { void tick().catch((error) => console.error("Worker cycle failed", error)); }, Math.max(pollMs, 1000)); await tick(); }
void main().catch((error) => { console.error("Worker startup failed", error); process.exitCode = 1; });
