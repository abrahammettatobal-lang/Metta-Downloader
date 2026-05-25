import fs from "fs";
import path from "path";
import { YtDlpError } from "./errors";

const BIN_DIR = path.join(process.cwd(), "bin");

let cachedPaths: { ytDlp: string; ffmpegDir: string } | null = null;

function getYtDlpFileName(): string {
  return process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp";
}

function getFfmpegFileName(): string {
  return process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg";
}

export function getYtDlpPath(): string {
  const ytDlp = path.join(BIN_DIR, getYtDlpFileName());
  if (!fs.existsSync(ytDlp)) {
    throw new YtDlpError(
      "yt-dlp no está disponible. Ejecuta npm install para descargarlo automáticamente.",
      "YTDLP_NOT_FOUND"
    );
  }
  return ytDlp;
}

export function getFfmpegLocation(): string {
  const ffmpeg = path.join(BIN_DIR, getFfmpegFileName());
  if (!fs.existsSync(ffmpeg)) {
    throw new YtDlpError(
      "ffmpeg no está disponible. Ejecuta npm install para instalar los binarios.",
      "FFMPEG_NOT_FOUND"
    );
  }
  return BIN_DIR;
}

export function getBinaryPaths(): { ytDlp: string; ffmpegDir: string } {
  if (!cachedPaths) {
    cachedPaths = {
      ytDlp: getYtDlpPath(),
      ffmpegDir: getFfmpegLocation(),
    };
  }
  return cachedPaths;
}

export async function ensureBinariesReady(): Promise<void> {
  getBinaryPaths();
}

export { BIN_DIR };
