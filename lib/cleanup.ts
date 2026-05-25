import fs from "fs/promises";
import path from "path";
import { deleteJob, getAllJobs, DOWNLOADS_DIR } from "./jobs";

const CLEANUP_INTERVAL_MS = 30 * 60 * 1000; // 30 minutes
const MAX_AGE_MS = 60 * 60 * 1000; // 1 hour

let cleanupStarted = false;

async function safeUnlink(filePath: string): Promise<void> {
  try {
    await fs.unlink(filePath);
  } catch {
    // File may already be deleted
  }
}

async function cleanupExpiredJobs(): Promise<void> {
  const now = Date.now();
  const jobs = getAllJobs();

  for (const job of jobs) {
    const isExpired = now > job.expiresAt || now - job.updatedAt > MAX_AGE_MS;
    const isTerminal = ["ready", "error", "expired"].includes(job.status);

    if (isExpired || (isTerminal && now - job.updatedAt > MAX_AGE_MS)) {
      if (job.filePath) {
        await safeUnlink(job.filePath);
      }
      if (job.status !== "expired") {
        job.status = "expired";
      }
      deleteJob(job.id);
    }
  }

  // Clean orphaned files in downloads dir
  try {
    const entries = await fs.readdir(DOWNLOADS_DIR);
    const activePaths = new Set(
      getAllJobs()
        .map((j) => j.filePath)
        .filter(Boolean)
    );

    for (const entry of entries) {
      if (entry === ".gitkeep") continue;
      const fullPath = path.join(DOWNLOADS_DIR, entry);
      if (!activePaths.has(fullPath)) {
        const stat = await fs.stat(fullPath).catch(() => null);
        if (stat && now - stat.mtimeMs > MAX_AGE_MS) {
          await safeUnlink(fullPath);
        }
      }
    }
  } catch {
    // Directory may not exist yet
  }
}

export async function ensureDownloadsDir(): Promise<void> {
  await fs.mkdir(DOWNLOADS_DIR, { recursive: true });
}

export function startCleanupScheduler(): void {
  if (cleanupStarted) return;
  cleanupStarted = true;

  ensureDownloadsDir().catch(() => {});

  setInterval(() => {
    cleanupExpiredJobs().catch(() => {});
  }, CLEANUP_INTERVAL_MS);
}

export { cleanupExpiredJobs };
