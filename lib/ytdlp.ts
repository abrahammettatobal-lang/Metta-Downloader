import fs from "fs/promises";
import path from "path";
import { ensureDownloadsDir } from "./cleanup";
import { hasYoutubeCookies } from "./cookies";
import { ensureBinariesReady } from "./binaries";
import { runDownloadOrchestrator } from "./download/orchestrator";
import {
  appendJobLog,
  createJob,
  DOWNLOADS_DIR,
  getJob,
  registerJob,
  releaseJob,
  setJobStatus,
  updateJob,
} from "./jobs";
import type { DownloadFormat, VideoMetadata } from "./types";
import { SEARCH_RESULT_COUNT, sanitizeFileName, validateUserInput } from "./validators";
import { extractVideoId, getInnertube, getVideoBasicInfo } from "./youtube-client";
import { findJobFile, getJobOrLoad, loadPersistedJob } from "./job-persistence";
import { checkYtDlp } from "./ytdlp-runner";
import { checkFfmpeg } from "./ffmpeg";
import { YtDlpError } from "./errors";

export { YtDlpError } from "./errors";
export { createJob };

function parseError(err: unknown): YtDlpError {
  const message = err instanceof Error ? err.message : String(err);
  const lower = message.toLowerCase();

  if (lower.includes("private") || lower.includes("unlisted")) {
    return new YtDlpError("Este video es privado o no está disponible.", "PRIVATE_VIDEO");
  }
  if (
    lower.includes("unavailable") ||
    lower.includes("not found") ||
    lower.includes("removed")
  ) {
    return new YtDlpError("El video no está disponible o fue eliminado.", "UNAVAILABLE");
  }
  if (lower.includes("live") || lower.includes("upcoming")) {
    return new YtDlpError("Los directos en vivo no están soportados.", "LIVE_NOT_SUPPORTED");
  }
  if (
    lower.includes("login required") ||
    lower.includes("non 2xx") ||
    lower.includes("fetch_failed") ||
    lower.includes("403") ||
    lower.includes("bloqueó")
  ) {
    return new YtDlpError(
      "YouTube bloqueó la descarga de este video. Prueba otro enlace o más tarde.",
      "UNAVAILABLE"
    );
  }
  if (
    lower.includes("age") ||
    lower.includes("sign in") ||
    lower.includes("bot")
  ) {
    return new YtDlpError(
      "YouTube bloqueó la descarga de este video (requiere verificación). Prueba otro enlace o más tarde.",
      "UNAVAILABLE"
    );
  }

  return new YtDlpError(message || "Error al procesar el video.", "METADATA_ERROR");
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function textField(value: any): string | undefined {
  if (!value) return undefined;
  if (typeof value === "string") return value;
  if (typeof value.text === "string" && value.text) return value.text;
  if (typeof value.toString === "function") {
    const s = value.toString();
    if (s && s !== "[object Object]") return s;
  }
  return undefined;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapSearchVideo(video: any): VideoMetadata | null {
  const id = video?.video_id ?? video?.id;
  if (!id || typeof id !== "string") return null;

  const title = textField(video.title) ?? "Sin título";

  const durationSec =
    video.duration?.seconds ??
    video.duration?.seconds_total ??
    (typeof video.duration === "number" ? video.duration : 0);

  if (durationSec > 2 * 60 * 60) return null;

  const isLive = Boolean(video.is_live) || video.is_live_content === true;
  if (isLive) return null;

  const channel =
    textField(video.author?.name) ??
    textField(video.short_byline_text) ??
    textField(video.long_byline_text) ??
    textField(video.channel?.name) ??
    "Canal desconocido";

  const thumb =
    video.thumbnails?.[0]?.url ??
    video.best_thumbnail?.url ??
    `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

  return {
    id,
    title,
    thumbnail: thumb,
    duration: Math.floor(durationSec),
    channel,
    url: `https://www.youtube.com/watch?v=${id}`,
    isLive: false,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapInfoToMetadata(info: any, videoId: string): VideoMetadata {
  const basic = info.basic_info ?? info;
  const duration = Math.floor(basic.duration ?? 0);

  if (basic.is_live || basic.is_upcoming) {
    throw new YtDlpError("Los directos en vivo no están soportados.", "LIVE_NOT_SUPPORTED");
  }
  if (duration > 2 * 60 * 60) {
    throw new YtDlpError("El video supera el límite máximo de 2 horas.", "DURATION_TOO_LONG");
  }

  return {
    id: videoId,
    title: basic.title ?? "Sin título",
    thumbnail:
      basic.thumbnail?.[0]?.url ??
      basic.thumbnail?.url ??
      `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    duration,
    channel: basic.author ?? basic.channel?.name ?? "Canal desconocido",
    url: `https://www.youtube.com/watch?v=${videoId}`,
    isLive: false,
  };
}

export async function checkSearchDependencies(): Promise<void> {
  await getInnertube();
}

export async function checkDownloadDependencies(format?: DownloadFormat): Promise<void> {
  await checkSearchDependencies();
  if (format === "mp3") {
    await checkFfmpeg();
  }
}

export async function checkDependencies(format?: DownloadFormat): Promise<void> {
  await checkDownloadDependencies(format);
  await checkYtDlp();
}

export async function searchVideos(rawInput: string): Promise<VideoMetadata[]> {
  const { input, isUrl } = validateUserInput(rawInput);

  try {
    const yt = await getInnertube();

    if (isUrl) {
      const videoId = extractVideoId(input);
      if (!videoId) {
        throw new YtDlpError("No se pudo extraer el ID del video.", "INVALID_URL");
      }
      const info = await getVideoBasicInfo(videoId);
      return [mapInfoToMetadata(info, videoId)];
    }

    const search = await yt.search(input, { type: "video" });
    const videos = search.videos ?? [];
    const results: VideoMetadata[] = [];
    const seen = new Set<string>();

    for (const video of videos) {
      if (results.length >= SEARCH_RESULT_COUNT) break;
      const meta = mapSearchVideo(video);
      if (!meta || seen.has(meta.id)) continue;
      seen.add(meta.id);
      results.push(meta);
    }

    if (results.length === 0) {
      throw new YtDlpError(
        "No se encontró ningún video con esa búsqueda.",
        "NOT_FOUND"
      );
    }

    return results;
  } catch (err) {
    if (err instanceof YtDlpError) throw err;
    throw parseError(err);
  }
}

export async function getVideoMetadata(rawInput: string): Promise<VideoMetadata> {
  const results = await searchVideos(rawInput);
  return results[0];
}

export async function startDownloadJob(options: {
  jobId: string;
  format: DownloadFormat;
  metadata: VideoMetadata;
}): Promise<void> {
  const { jobId, format, metadata } = options;
  await ensureDownloadsDir();
  await ensureBinariesReady();

  let job = getJob(jobId);
  if (!job) {
    const persisted = await loadPersistedJob(jobId);
    if (persisted) {
      job = {
        ...persisted,
        metadata,
        format,
        input: metadata.url,
      };
      registerJob(job);
    }
  }
  if (!job) return;

  const videoId = metadata.id;
  const title = metadata.title;
  const ext = format === "mp3" ? "mp3" : "mp4";
  const outputPath = path.join(DOWNLOADS_DIR, `${jobId}.${ext}`);
  const videoUrl = metadata.url || `https://www.youtube.com/watch?v=${videoId}`;

  setJobStatus(jobId, "downloading", 0);
  appendJobLog(jobId, `Iniciando descarga: ${title}`);
  if (hasYoutubeCookies()) {
    appendJobLog(jobId, "Usando cookies de YouTube (data/cookies.txt)");
  }

  try {
    appendJobLog(jobId, "Descargando archivo...");
    setJobStatus(jobId, "downloading", 5);

    const { providerId, providerLabel } = await runDownloadOrchestrator(
      {
        videoId,
        format,
        metadata,
        outputPath,
        videoUrl,
      },
      {
        onProgress: (pct) => {
          setJobStatus(jobId, "downloading", Math.max(5, Math.min(99, pct * 0.95)));
        },
        onLog: (line) => appendJobLog(jobId, line),
      }
    );

    const safeTitle = sanitizeFileName(title);

    const resolved = path.resolve(outputPath);
    const downloadsResolved = path.resolve(DOWNLOADS_DIR);
    if (!resolved.startsWith(downloadsResolved)) {
      throw new YtDlpError("Acceso al archivo denegado.", "PATH_TRAVERSAL");
    }

    const stat = await fs.stat(resolved);
    const fileName = `${safeTitle}.${ext}`;

    updateJob(jobId, {
      status: "ready",
      progress: 100,
      filePath: resolved,
      fileName,
      fileSize: stat.size,
      providerUsed: providerLabel || providerId,
    });
    appendJobLog(jobId, `Archivo listo: ${fileName}`);
  } catch (err) {
    await fs.unlink(outputPath).catch(() => {});

    const ytErr = err instanceof YtDlpError ? err : parseError(err);
    updateJob(jobId, { status: "error", error: ytErr.message });
    appendJobLog(jobId, ytErr.message);
  } finally {
    releaseJob(jobId);
  }
}

export function getJobProgress(id: string) {
  const job = getJob(id);
  if (!job) return null;

  return formatJobProgress(job);
}

export async function getJobProgressAsync(id: string) {
  const job = await getJobOrLoad(id);
  if (!job) return null;
  return formatJobProgress(job);
}

function formatJobProgress(job: NonNullable<ReturnType<typeof getJob>>) {
  return {
    id: job.id,
    status: job.status,
    progress: job.progress,
    logs: job.logs,
    error: job.error,
    fileName: job.fileName,
    fileSize: job.fileSize,
    savePath: job.filePath,
    providerUsed: job.providerUsed ?? null,
  };
}

export async function getDownloadedFile(id: string) {
  let job = await getJobOrLoad(id);
  if (!job) return null;

  let resolved = job.filePath ? path.resolve(job.filePath) : null;
  const downloadsResolved = path.resolve(DOWNLOADS_DIR);

  if (!resolved || !resolved.startsWith(downloadsResolved)) {
    const found = await findJobFile(id);
    if (!found) return null;
    resolved = path.resolve(found.path);
    job = { ...job, filePath: resolved, fileName: found.fileName, fileSize: found.size };
  }

  try {
    await fs.access(resolved);
    const stat = await fs.stat(resolved);
    return {
      path: resolved,
      fileName: job.fileName ?? path.basename(resolved),
      size: job.fileSize ?? stat.size,
    };
  } catch {
    return null;
  }
}
