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
    return {
      file: "yt-dlp",
      url: "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos",
    };
  }

  if (platform === "linux") {
    const url =
      arch === "arm64"
        ? "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux_aarch64"
        : "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux";
    return { file: "yt-dlp", url };
  }

  throw new Error(`Plataforma no soportada: ${platform}-${arch}`);
}

function getFfmpegFileName() {
  return process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg";
}

function getFfprobeFileName() {
  return process.platform === "win32" ? "ffprobe.exe" : "ffprobe";
}

async function download(url, dest) {
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) {
    throw new Error(`Error al descargar (${res.status}): ${url}`);
  }
  const buffer = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buffer);
}

function copyBinary(source, dest) {
  if (!source || !fs.existsSync(source)) {
    throw new Error(`Binario no encontrado: ${source}`);
  }
  fs.copyFileSync(source, dest);
  if (process.platform !== "win32") {
    fs.chmodSync(dest, 0o755);
  }
}

function verifyBinary(binaryPath) {
  if (!fs.existsSync(binaryPath)) return false;

  const stat = fs.statSync(binaryPath);
  if (stat.size < 100_000) return false;

  const result = spawnSync(binaryPath, ["--version"], {
    encoding: "utf8",
    timeout: 15_000,
    windowsHide: true,
  });

  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
  return result.status === 0 || /\d{4}\.\d{2}\.\d{2}/.test(output);
}

async function installYtDlp() {
  const { file, url } = getYtDlpAsset();
  const dest = path.join(BIN_DIR, file);

  if (verifyBinary(dest)) {
    console.log(`[metta-downloader] yt-dlp verificado: ${dest}`);
    return;
  }

  if (fs.existsSync(dest)) {
    console.log("[metta-downloader] yt-dlp inválido, reinstalando...");
    fs.unlinkSync(dest);
  }

  console.log("[metta-downloader] Descargando yt-dlp...");
  await download(url, dest);

  if (process.platform !== "win32") {
    fs.chmodSync(dest, 0o755);
  }

  if (!verifyBinary(dest)) {
    throw new Error(`yt-dlp descargado pero no ejecutable: ${dest}`);
  }

  console.log(`[metta-downloader] yt-dlp listo en ${dest}`);
}

function installFfmpeg() {
  const ffmpegDest = path.join(BIN_DIR, getFfmpegFileName());
  const ffprobeDest = path.join(BIN_DIR, getFfprobeFileName());

  if (!verifyBinary(ffmpegDest)) {
    if (fs.existsSync(ffmpegDest)) fs.unlinkSync(ffmpegDest);
    const ffmpegSource = require("ffmpeg-static");
    copyBinary(ffmpegSource, ffmpegDest);
    console.log(`[metta-downloader] ffmpeg copiado a ${ffmpegDest}`);
  } else {
    console.log(`[metta-downloader] ffmpeg verificado: ${ffmpegDest}`);
  }

  if (verifyBinary(ffprobeDest)) {
    console.log(`[metta-downloader] ffprobe verificado: ${ffprobeDest}`);
    return;
  }

  try {
    if (fs.existsSync(ffprobeDest)) fs.unlinkSync(ffprobeDest);
    const ffprobeSource = require("ffprobe-static").path;
    copyBinary(ffprobeSource, ffprobeDest);
    console.log(`[metta-downloader] ffprobe copiado a ${ffprobeDest}`);
  } catch {
    console.warn("[metta-downloader] ffprobe no disponible, continuando solo con ffmpeg");
  }
}

async function main() {
  fs.mkdirSync(BIN_DIR, { recursive: true });
  await installYtDlp();
  installFfmpeg();
  console.log("[metta-downloader] Binarios listos.");
}

main().catch((err) => {
  console.error("[metta-downloader] Error instalando binarios:", err.message);
  process.exit(1);
});
