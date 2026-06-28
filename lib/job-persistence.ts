import fs from "fs/promises";
import path from "path";
import type { DownloadJob } from "./types";

const DOWNLOADS_DIR = path.join(process.cwd(), "tmp-downloads");

const META_EXT = ".meta.json";

function metaPath(jobId: string): string {
  return path.join(DOWNLOADS_DIR, `${jobId}${META_EXT}`);
}

export async function persistJob(job: DownloadJob): Promise<void> {
  await fs.mkdir(DOWNLOADS_DIR, { recursive: true });
  const payload = {
    id: job.id,
    status: job.status,
    progress: job.progress,
    format: job.format,
    filePath: job.filePath,
    fileName: job.fileName,
    fileSize: job.fileSize,
    error: job.error,
    logs: job.logs.slice(-50),
    providerUsed: job.providerUsed,
    updatedAt: job.updatedAt,
    expiresAt: job.expiresAt,
  };
  await fs.writeFile(metaPath(job.id), JSON.stringify(payload), "utf8");
}

export async function loadPersistedJob(jobId: string): Promise<DownloadJob | null> {
  try {
    const raw = await fs.readFile(metaPath(jobId), "utf8");
    const data = JSON.parse(raw) as DownloadJob;
    if (!data?.id) return null;
    return data;
  } catch {
    return null;
  }
}

export async function deletePersistedJob(jobId: string): Promise<void> {
  await fs.unlink(metaPath(jobId)).catch(() => {});
}

export async function findJobFile(
  jobId: string
): Promise<{ path: string; fileName: string; size: number } | null> {
  try {
    const entries = await fs.readdir(DOWNLOADS_DIR);
    const prefix = `${jobId}.`;
    const media = entries.filter(
      (name) => name.startsWith(prefix) && !name.endsWith(META_EXT)
    );
    if (media.length === 0) return null;

    media.sort();
    const fileName = media[0];
    const filePath = path.join(DOWNLOADS_DIR, fileName);
    const stat = await fs.stat(filePath);
    if (!stat.isFile() || stat.size === 0) return null;

    return { path: filePath, fileName, size: stat.size };
  } catch {
    return null;
  }
}

export async function getJobOrLoad(jobId: string): Promise<DownloadJob | null> {
  const { getJob } = await import("./jobs");
  const inMemory = getJob(jobId);
  if (inMemory) return inMemory;

  const persisted = await loadPersistedJob(jobId);
  if (persisted) return persisted;

  const file = await findJobFile(jobId);
  if (!file) return null;

  const now = Date.now();
  return {
    id: jobId,
    ip: "",
    status: "ready",
    progress: 100,
    format: file.fileName.endsWith(".mp3") ? "mp3" : "mp4",
    metadata: {
      id: "",
      title: file.fileName,
      thumbnail: "",
      duration: 0,
      channel: "",
      url: "",
      isLive: false,
    },
    input: "",
    filePath: file.path,
    fileName: file.fileName,
    fileSize: file.size,
    logs: [],
    error: null,
    providerUsed: null,
    createdAt: now,
    updatedAt: now,
    expiresAt: now + 60 * 60 * 1000,
  };
}
