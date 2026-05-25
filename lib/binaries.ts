import fs from "fs";
import path from "path";
import { spawnSync } from "child_process";
import { YtDlpError } from "./errors";

const BIN_DIR = path.join(process.cwd(), "bin");

let cachedPaths: { ytDlp: string; ffmpegDir: string } | null = null;

function getYtDlpFileName(): string {
  return process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp";
}

function getFfmpegFileName(): string {
  return process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg";
}

function verifyBinaryAtPath(binaryPath: string): boolean {
  if (!fs.existsSync(binaryPath)) return false;
  const stat = fs.statSync(binaryPath);
  if (stat.size < 100_000) return false;

  try {
    if (process.platform !== "win32") {
      fs.chmodSync(binaryPath, 0o755);
    }
  } catch {
    // ignore
  }

  const result = spawnSync(binaryPath, ["--version"], {
    encoding: "utf8",
    timeout: 15_000,
    windowsHide: true,
  });

  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
  return result.status === 0 || /\d{4}\.\d{2}\.\d{2}/.test(output);
}

function runInstallScript(): void {
  cachedPaths = null;
  const scriptPath = path.join(process.cwd(), "scripts", "install-binaries.mjs");
  const result = spawnSync(process.execPath, [scriptPath], {
    cwd: process.cwd(),
    encoding: "utf8",
    stdio: "pipe",
    timeout: 120_000,
  });

  if (result.status !== 0) {
    const detail = `${result.stderr ?? ""}${result.stdout ?? ""}`.trim();
    throw new YtDlpError(
      `No se pudieron instalar los binarios.${detail ? ` ${detail.slice(0, 200)}` : ""}`,
      "BINARY_ERROR"
    );
  }
}

export function getYtDlpPath(): string {
  const ytDlp = path.join(BIN_DIR, getYtDlpFileName());
  if (!verifyBinaryAtPath(ytDlp)) {
    runInstallScript();
    if (!verifyBinaryAtPath(ytDlp)) {
      throw new YtDlpError(
        "yt-dlp no está disponible. Ejecuta npm install para descargarlo automáticamente.",
        "YTDLP_NOT_FOUND"
      );
    }
  }
  return ytDlp;
}

export function getFfmpegLocation(): string {
  const ffmpeg = path.join(BIN_DIR, getFfmpegFileName());
  if (!verifyBinaryAtPath(ffmpeg)) {
    runInstallScript();
  }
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
