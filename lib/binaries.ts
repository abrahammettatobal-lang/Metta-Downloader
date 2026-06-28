import fs from "fs";
import path from "path";
import { spawnSync } from "child_process";
import { YtDlpError } from "./errors";

const BIN_DIR = path.join(process.cwd(), "bin");

function getYtDlpFileName(): string {
  return process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp";
}

function getFfmpegFileName(): string {
  return process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg";
}

function runInstallScript(): void {
  const scriptPath = path.join(process.cwd(), "scripts", "install-binaries.mjs");
  const result = spawnSync(process.execPath, [scriptPath], {
    cwd: process.cwd(),
    encoding: "utf8",
    stdio: "pipe",
    timeout: 180_000,
  });
  if (result.status !== 0) {
    throw new YtDlpError(
      "No se pudieron instalar los binarios. Ejecuta npm install.",
      "YTDLP_NOT_FOUND"
    );
  }
}

function verifyBinary(binaryPath: string, args: string[]): boolean {
  if (!fs.existsSync(binaryPath)) return false;
  const result = spawnSync(binaryPath, args, {
    encoding: "utf8",
    stdio: "pipe",
    timeout: 15_000,
    windowsHide: true,
  });
  return result.status === 0;
}

export function getYtDlpPath(): string {
  const ytDlp = path.join(BIN_DIR, getYtDlpFileName());
  if (!verifyBinary(ytDlp, ["--version"])) {
    runInstallScript();
  }
  if (!verifyBinary(ytDlp, ["--version"])) {
    throw new YtDlpError(
      "yt-dlp no está disponible. Ejecuta npm install.",
      "YTDLP_NOT_FOUND"
    );
  }
  return ytDlp;
}

export function getFfmpegPath(): string {
  const ffmpeg = path.join(BIN_DIR, getFfmpegFileName());
  if (!verifyBinary(ffmpeg, ["-version"])) {
    runInstallScript();
  }
  if (!verifyBinary(ffmpeg, ["-version"])) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const bundled = require("ffmpeg-static") as string | null;
    if (bundled && fs.existsSync(bundled)) {
      fs.mkdirSync(BIN_DIR, { recursive: true });
      fs.copyFileSync(bundled, ffmpeg);
      if (process.platform !== "win32") fs.chmodSync(ffmpeg, 0o755);
    }
  }
  if (!verifyBinary(ffmpeg, ["-version"])) {
    throw new YtDlpError(
      "ffmpeg no está disponible. Ejecuta npm install.",
      "FFMPEG_NOT_FOUND"
    );
  }
  return ffmpeg;
}

export async function ensureBinariesReady(): Promise<void> {
  getYtDlpPath();
  getFfmpegPath();
}

export { BIN_DIR };
