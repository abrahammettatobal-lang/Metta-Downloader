import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { spawnSync } from "child_process";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const BIN_DIR = path.join(ROOT, "bin");

function getYtDlpAsset() {
  const { platform, arch } = process;

  if (platform === "win32") {
    return {
      file: "yt-dlp.exe",
      url: "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe",
    };
  }

  if (platform === "darwin") {
    const suffix = arch === "arm64" ? "macos" : "macos";
    return {
      file: "yt-dlp",
      url: `https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_${suffix}`,
    };
  }

  if (arch === "arm64") {
    return {
      file: "yt-dlp",
      url: "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux_aarch64",
    };
  }

  return {
    file: "yt-dlp",
    url: "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux",
  };
}

function getFfmpegFileName() {
  return process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg";
}

async function downloadFile(url, dest) {
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} al descargar ${url}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
}

function verifyBinary(binaryPath, args) {
  if (!fs.existsSync(binaryPath)) return false;
  const result = spawnSync(binaryPath, args, {
    encoding: "utf8",
    stdio: "pipe",
    timeout: 15_000,
    windowsHide: true,
  });
  return result.status === 0;
}

async function installYtDlp() {
  const { file, url } = getYtDlpAsset();
  const dest = path.join(BIN_DIR, file);

  if (verifyBinary(dest, ["--version"])) {
    console.log(`[metta-downloader] yt-dlp ya instalado: ${dest}`);
    return;
  }

  console.log(`[metta-downloader] Descargando yt-dlp desde ${url}`);
  await downloadFile(url, dest);
  if (process.platform !== "win32") {
    fs.chmodSync(dest, 0o755);
  }
  console.log(`[metta-downloader] yt-dlp instalado en ${dest}`);
}

function installFfmpeg() {
  const ffmpegDest = path.join(BIN_DIR, getFfmpegFileName());

  if (verifyBinary(ffmpegDest, ["-version"])) {
    console.log(`[metta-downloader] ffmpeg ya instalado: ${ffmpegDest}`);
    return;
  }

  const ffmpegSource = require("ffmpeg-static");
  if (!ffmpegSource || !fs.existsSync(ffmpegSource)) {
    throw new Error("ffmpeg-static no encontrado");
  }

  fs.mkdirSync(BIN_DIR, { recursive: true });
  fs.copyFileSync(ffmpegSource, ffmpegDest);
  if (process.platform !== "win32") {
    fs.chmodSync(ffmpegDest, 0o755);
  }

  console.log(`[metta-downloader] ffmpeg copiado a ${ffmpegDest}`);
}

async function main() {
  fs.mkdirSync(BIN_DIR, { recursive: true });
  await installYtDlp();
  installFfmpeg();
  console.log("[metta-downloader] Binarios listos (yt-dlp + ffmpeg).");
}

main().catch((err) => {
  console.error("[metta-downloader] Error:", err.message);
  process.exit(1);
});
