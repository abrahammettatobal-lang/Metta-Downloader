import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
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
        : "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp";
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

async function installYtDlp() {
  const { file, url } = getYtDlpAsset();
  const dest = path.join(BIN_DIR, file);

  if (fs.existsSync(dest)) {
    console.log(`[metta-downloader] yt-dlp ya instalado: ${dest}`);
    return;
  }

  console.log("[metta-downloader] Descargando yt-dlp...");
  await download(url, dest);

  if (process.platform !== "win32") {
    fs.chmodSync(dest, 0o755);
  }

  console.log(`[metta-downloader] yt-dlp listo en ${dest}`);
}

function installFfmpeg() {
  const ffmpegDest = path.join(BIN_DIR, getFfmpegFileName());
  const ffprobeDest = path.join(BIN_DIR, getFfprobeFileName());

  if (fs.existsSync(ffmpegDest)) {
    console.log(`[metta-downloader] ffmpeg ya instalado: ${ffmpegDest}`);
  } else {
    const ffmpegSource = require("ffmpeg-static");
    copyBinary(ffmpegSource, ffmpegDest);
    console.log(`[metta-downloader] ffmpeg copiado a ${ffmpegDest}`);
  }

  if (fs.existsSync(ffprobeDest)) {
    console.log(`[metta-downloader] ffprobe ya instalado: ${ffprobeDest}`);
    return;
  }

  try {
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
