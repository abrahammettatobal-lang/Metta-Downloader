import type { DownloadJob, DownloadFormat, JobStatus, VideoMetadata } from "./types";
import { DOWNLOADS_DIR } from "./downloads-dir";
import { deletePersistedJob, persistJob } from "./job-persistence";

export { DOWNLOADS_DIR };

const jobs = new Map<string, DownloadJob>();
const ipActiveJobs = new Map<string, Set<string>>();
const ipRequestTimestamps = new Map<string, number[]>();

const MAX_ACTIVE_JOBS_PER_IP = 2;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const JOB_TTL_MS = 60 * 60 * 1000; // 1 hour

export function registerJob(job: DownloadJob): void {
  jobs.set(job.id, job);
}

export function createJob(params: {
  ip: string;
  format: DownloadFormat;
  metadata: VideoMetadata;
  input: string;
}): DownloadJob {
  const id = crypto.randomUUID();
  const now = Date.now();

  const job: DownloadJob = {
    id,
    ip: params.ip,
    status: "fetching_metadata",
    progress: 0,
    format: params.format,
    metadata: params.metadata,
    input: params.input,
    filePath: null,
    fileName: null,
    fileSize: null,
    logs: [],
    error: null,
    providerUsed: null,
    createdAt: now,
    updatedAt: now,
    expiresAt: now + JOB_TTL_MS,
  };

  jobs.set(id, job);
  trackActiveJob(params.ip, id);
  void persistJob(job);
  return job;
}

export function getJob(id: string): DownloadJob | undefined {
  return jobs.get(id);
}

export function updateJob(
  id: string,
  updates: Partial<Omit<DownloadJob, "id" | "createdAt">>
): DownloadJob | undefined {
  const job = jobs.get(id);
  if (!job) return undefined;

  Object.assign(job, updates, { updatedAt: Date.now() });
  void persistJob(job);
  return job;
}

export function appendJobLog(id: string, line: string): void {
  const job = jobs.get(id);
  if (!job) return;
  job.logs.push(line);
  if (job.logs.length > 50) {
    job.logs = job.logs.slice(-50);
  }
  job.updatedAt = Date.now();
}

export function setJobStatus(id: string, status: JobStatus, progress?: number): void {
  const job = jobs.get(id);
  if (!job) return;
  job.status = status;
  if (progress !== undefined) job.progress = progress;
  job.updatedAt = Date.now();
  void persistJob(job);
}

export function releaseJob(id: string): void {
  const job = jobs.get(id);
  if (!job) return;
  const ipSet = ipActiveJobs.get(job.ip);
  if (ipSet) {
    ipSet.delete(id);
    if (ipSet.size === 0) ipActiveJobs.delete(job.ip);
  }
}

function trackActiveJob(ip: string, jobId: string): void {
  if (!ipActiveJobs.has(ip)) {
    ipActiveJobs.set(ip, new Set());
  }
  ipActiveJobs.get(ip)!.add(jobId);
}

export function canStartJob(ip: string): { allowed: boolean; reason?: string } {
  const active = ipActiveJobs.get(ip);
  const activeCount = active
    ? [...active].filter((id) => {
        const job = jobs.get(id);
        return job && !["ready", "error", "expired"].includes(job.status);
      }).length
    : 0;

  if (activeCount >= MAX_ACTIVE_JOBS_PER_IP) {
    return {
      allowed: false,
      reason: "Demasiadas descargas activas. Espera a que termine una descarga antes de iniciar otra.",
    };
  }
  return { allowed: true };
}

export function checkRateLimit(ip: string): { allowed: boolean; reason?: string } {
  const now = Date.now();
  const timestamps = (ipRequestTimestamps.get(ip) ?? []).filter(
    (t) => now - t < RATE_LIMIT_WINDOW_MS
  );
  timestamps.push(now);
  ipRequestTimestamps.set(ip, timestamps);

  if (timestamps.length > RATE_LIMIT_MAX_REQUESTS) {
    return {
      allowed: false,
      reason: "Demasiadas solicitudes. Intenta de nuevo en un minuto.",
    };
  }
  return { allowed: true };
}

export function getAllJobs(): DownloadJob[] {
  return [...jobs.values()];
}

export function deleteJob(id: string): void {
  releaseJob(id);
  jobs.delete(id);
  void deletePersistedJob(id);
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "127.0.0.1";
}
