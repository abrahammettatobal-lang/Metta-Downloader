import { spawn } from "child_process";
import fs from "fs/promises";
import path from "path";
import { ensureDownloadsDir } from "./cleanup";
import {
  appendJobLog,
  createJob,
  DOWNLOADS_DIR,
  getJob,
  releaseJob,
  setJobStatus,
  updateJob,
} from "./jobs";
import type { DownloadFormat, VideoMetadata } from "./types";
import {
  buildYtDlpTarget,
  SEARCH_RESULT_COUNT,
  sanitizeFileName,
  validateUserInput,
} from "./validators";

interface YtDlpJson {
  id?: string;
  title?: string;
  thumbnail?: string;
  duration?: number;
  uploader?: string;
  channel?: string;
  webpage_url?: string;
  original_url?: string;
  url?: string;
  is_live?: boolean;
  live_status?: string;
  availability?: string;
  is_upcoming?: boolean;
  _type?: string;
}

import { ensureBinariesReady, getBinaryPaths } from "./binaries";
import { YtDlpError } from "./errors";

function stripAnsi(text: string): string {
  return text.replace(/\x1b\[[0-9;]*m/g, "");
}

function parseProgressLine(line: string): number | null {
  const clean = stripAnsi(line);
  const downloadMatch = clean.match(/\[download\]\s*(\d+(?:\.\d+)?)%/);
  const extractMatch = clean.match(/\[ExtractAudio\]\s*(\d+(?:\.\d+)?)%/);
  const mergeMatch = clean.match(/\[Merger\]\s*(\d+(?:\.\d+)?)?/);
  if (downloadMatch) return parseFloat(downloadMatch[1]);
  if (extractMatch) return parseFloat(extractMatch[1]);
  if (mergeMatch) return 95;
  return null;
}

class OutputLineParser {
  private buffer = "";

  feed(chunk: string, onLine: (line: string) => void): void {
    this.buffer += chunk;
    const parts = this.buffer.split(/[\r\n]/);
    this.buffer = parts.pop() ?? "";
    for (const part of parts) {
      const line = stripAnsi(part).trim();
      if (line) onLine(line);
    }
  }

  flush(onLine: (line: string) => void): void {
    const line = stripAnsi(this.buffer).trim();
    if (line) onLine(line);
    this.buffer = "";
  }
}

function parseJsonLine(line: string): YtDlpJson | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith("{")) return null;
  try {
    return JSON.parse(trimmed) as YtDlpJson;
  } catch {
    return null;
  }
}

function mapMetadata(data: YtDlpJson, fallbackUrl: string): VideoMetadata {
  const isLive =
    data.is_live === true ||
    data.live_status === "is_live" ||
    data.live_status === "is_upcoming";

  return {
    id: data.id ?? "unknown",
    title: data.title ?? "Sin título",
    thumbnail: data.thumbnail ?? "",
    duration: data.duration ?? 0,
    channel: data.uploader ?? data.channel ?? "Canal desconocido",
    url: data.webpage_url ?? data.original_url ?? data.url ?? fallbackUrl,
    isLive,
  };
}

function runYtDlp(
  args: string[],
  onLine?: (line: string) => void
): Promise<{ stdout: string; stderr: string; code: number }> {
  const { ytDlp, ffmpegDir } = getBinaryPaths();
  const stdoutParser = new OutputLineParser();
  const stderrParser = new OutputLineParser();

  return new Promise((resolve, reject) => {
    const child = spawn(ytDlp, ["--ffmpeg-location", ffmpegDir, ...args], {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk: Buffer) => {
      const text = chunk.toString();
      stdout += text;
      if (onLine) stdoutParser.feed(text, onLine);
    });

    child.stderr.on("data", (chunk: Buffer) => {
      const text = chunk.toString();
      stderr += text;
      if (onLine) stderrParser.feed(text, onLine);
    });

    child.on("error", (err) => {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        reject(
          new YtDlpError(
            "yt-dlp no está disponible. Ejecuta npm install para descargarlo.",
            "YTDLP_NOT_FOUND"
          )
        );
      } else {
        reject(
          new YtDlpError(`Error al ejecutar yt-dlp: ${err.message}`, "SPAWN_ERROR")
        );
      }
    });

    child.on("close", (code) => {
      if (onLine) {
        stdoutParser.flush(onLine);
        stderrParser.flush(onLine);
      }
      resolve({ stdout, stderr, code: code ?? 1 });
    });
  });
}

async function checkBinary(binaryPath: string, versionArg: string, code: string, label: string): Promise<void> {
  if (process.platform !== "win32") {
    try {
      await fs.chmod(binaryPath, 0o755);
    } catch {
      // Ignore chmod errors on Windows-mounted paths, etc.
    }
  }

  return new Promise((resolve, reject) => {
    const child = spawn(binaryPath, [versionArg], {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });

    let stdout = "";
    let stderr = "";

    child.stdout?.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
    });

    child.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    child.on("error", () => {
      reject(
        new YtDlpError(
          `${label} no está disponible. Ejecuta npm install.`,
          code
        )
      );
    });

    child.on("close", (exitCode) => {
      const output = `${stdout}${stderr}`.trim();
      const looksValid =
        exitCode === 0 || /\d{4}\.\d{2}\.\d{2}/.test(output) || output.length > 0;

      if (looksValid) {
        resolve();
        return;
      }

      reject(
        new YtDlpError(
          `${label} falló al verificar versión.${output ? ` Detalle: ${output.slice(0, 200)}` : ""}`,
          "BINARY_ERROR"
        )
      );
    });
  });
}

export async function checkDependencies(format?: DownloadFormat): Promise<void> {
  await ensureBinariesReady();
  const { ytDlp } = getBinaryPaths();
  await checkBinary(ytDlp, "--version", "YTDLP_NOT_FOUND", "yt-dlp");

  if (format === "mp3") {
    const { ffmpegDir } = getBinaryPaths();
    const ffmpegName = process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg";
    const ffmpegPath = path.join(ffmpegDir, ffmpegName);
    await checkBinary(ffmpegPath, "-version", "FFMPEG_NOT_FOUND", "ffmpeg");
  }
}

function isValidSearchEntry(data: YtDlpJson): boolean {
  if (!data.id || data._type === "playlist") return false;
  if (
    data.is_live === true ||
    data.live_status === "is_live" ||
    data.is_upcoming === true
  ) {
    return false;
  }
  const duration = data.duration ?? 0;
  if (duration > 2 * 60 * 60) return false;
  return true;
}

function parseMetadataFromJson(data: YtDlpJson): VideoMetadata | null {
  if (!isValidSearchEntry(data)) return null;

  const url =
    data.webpage_url ??
    data.original_url ??
    data.url ??
    `https://www.youtube.com/watch?v=${data.id}`;

  const metadata = mapMetadata(data, url);
  if (!metadata.thumbnail && metadata.id !== "unknown") {
    metadata.thumbnail = `https://i.ytimg.com/vi/${metadata.id}/hqdefault.jpg`;
  }
  return metadata;
}

export async function searchVideos(rawInput: string): Promise<VideoMetadata[]> {
  const { input, isUrl } = validateUserInput(rawInput);
  const searchCount = isUrl ? 1 : SEARCH_RESULT_COUNT;
  const target = buildYtDlpTarget(input, isUrl, searchCount);

  const args = ["--dump-json", "--no-playlist", "--no-warnings"];
  if (!isUrl) args.push("--flat-playlist");
  args.push(target);

  const { stdout, stderr, code } = await runYtDlp(args);

  if (code !== 0) {
    const hint = (stderr + stdout).toLowerCase();
    if (hint.includes("private video") || hint.includes("private")) {
      throw new YtDlpError(
        "Este video es privado o no está disponible.",
        "PRIVATE_VIDEO"
      );
    }
    if (hint.includes("video unavailable") || hint.includes("not available")) {
      throw new YtDlpError(
        "El video no está disponible o fue eliminado.",
        "UNAVAILABLE"
      );
    }
    throw new YtDlpError(
      stderr.trim() || "Error al obtener metadata del video.",
      "METADATA_ERROR",
      stderr.trim() || undefined
    );
  }

  const results: VideoMetadata[] = [];
  const seen = new Set<string>();

  for (const line of stdout.split("\n")) {
    const parsed = parseJsonLine(line);
    if (!parsed) continue;
    const metadata = parseMetadataFromJson(parsed);
    if (!metadata || seen.has(metadata.id)) continue;
    seen.add(metadata.id);
    results.push(metadata);
  }

  if (results.length === 0) {
    throw new YtDlpError(
      "No se encontró ningún video con esa búsqueda o URL.",
      "NOT_FOUND"
    );
  }

  return results;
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

  const job = getJob(jobId);
  if (!job) return;

  const target = metadata.url;
  const safeTitle = sanitizeFileName(metadata.title);
  const ext = format === "mp3" ? "mp3" : "mp4";
  const outputBase = path.join(DOWNLOADS_DIR, jobId);

  setJobStatus(jobId, "downloading", 0);
  appendJobLog(jobId, `Iniciando descarga: ${metadata.title}`);

  const args: string[] = [
    "--no-playlist",
    "--no-warnings",
    "--newline",
    "--color",
    "no_color",
    "--progress",
    "-o",
    `${outputBase}.%(ext)s`,
    "--print",
    "after_move:filepath",
  ];

  if (format === "mp4") {
    args.push(
      "-f",
      "bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/best",
      "--merge-output-format",
      "mp4"
    );
  } else {
    args.push("-x", "--audio-format", "mp3", "--audio-quality", "0");
  }

  args.push(target);

  try {
    let lastProgress = 0;
    let sawExtract = false;

    const handleLine = (line: string) => {
      appendJobLog(jobId, line);

      if (line.includes("[ExtractAudio]") || line.includes("[Merger]")) {
        sawExtract = true;
        setJobStatus(jobId, "converting", Math.max(lastProgress, 1));
      } else if (
        lastProgress === 0 &&
        (line.includes("[info]") ||
          line.includes("Downloading") ||
          line.includes("[youtube]"))
      ) {
        setJobStatus(jobId, "downloading", 1);
      }

      const pct = parseProgressLine(line);
      if (pct !== null) {
        lastProgress = pct;
        setJobStatus(jobId, sawExtract ? "converting" : "downloading", pct);
      }
    };

    const { stdout, stderr, code } = await runYtDlp(args, handleLine);

    if (code !== 0) {
      const hint = (stderr || stdout).slice(-500);
      if (hint.toLowerCase().includes("ffmpeg") || hint.toLowerCase().includes("ffprobe")) {
        throw new YtDlpError(
          "ffmpeg no está disponible. Es necesario para convertir a MP3.",
          "FFMPEG_NOT_FOUND"
        );
      }
      throw new YtDlpError(
        "Error durante la descarga o conversión.",
        "DOWNLOAD_FAILED",
        hint.trim()
      );
    }

    const outputLines = stdout
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    let filePath = outputLines[outputLines.length - 1] ?? `${outputBase}.${ext}`;

    try {
      await fs.access(filePath);
    } catch {
      const dirEntries = await fs.readdir(DOWNLOADS_DIR);
      const match = dirEntries.find((f) => f.startsWith(jobId));
      if (match) {
        filePath = path.join(DOWNLOADS_DIR, match);
      }
    }

    const resolved = path.resolve(filePath);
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
    });
    appendJobLog(jobId, `Archivo listo: ${fileName}`);
  } catch (err) {
    const message =
      err instanceof YtDlpError
        ? err.message
        : err instanceof Error
          ? err.message
          : "Error desconocido";
    updateJob(jobId, {
      status: "error",
      error: message,
    });
    appendJobLog(jobId, message);
  } finally {
    releaseJob(jobId);
  }
}

export function getJobProgress(id: string) {
  const job = getJob(id);
  if (!job) return null;

  return {
    id: job.id,
    status: job.status,
    progress: job.progress,
    logs: job.logs,
    error: job.error,
    fileName: job.fileName,
    fileSize: job.fileSize,
    savePath: job.filePath,
  };
}

export async function getDownloadedFile(id: string) {
  const job = getJob(id);
  if (!job?.filePath) return null;

  const resolved = path.resolve(job.filePath);
  const downloadsResolved = path.resolve(DOWNLOADS_DIR);
  if (!resolved.startsWith(downloadsResolved)) return null;

  try {
    await fs.access(resolved);
    return {
      path: resolved,
      fileName: job.fileName ?? path.basename(resolved),
      size: job.fileSize ?? 0,
    };
  } catch {
    return null;
  }
}

export { createJob };
export { YtDlpError } from "./errors";
