import { spawn } from "child_process";
import fs from "fs";
import { getFfmpegPath } from "./binaries";

export function convertToMp3(inputPath: string, outputPath: string): Promise<void> {
  const ffmpeg = getFfmpegPath();

  return new Promise((resolve, reject) => {
    const child = spawn(
      ffmpeg,
      ["-y", "-i", inputPath, "-vn", "-acodec", "libmp3lame", "-q:a", "0", outputPath],
      { stdio: ["ignore", "ignore", "pipe"], windowsHide: true }
    );

    let stderr = "";
    child.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(stderr.slice(-300) || "ffmpeg falló al convertir a MP3"));
    });
  });
}

export async function checkFfmpeg(): Promise<void> {
  const ffmpeg = getFfmpegPath();
  if (!fs.existsSync(ffmpeg)) {
    throw new Error("ffmpeg no está disponible. Ejecuta npm install.");
  }

  return new Promise((resolve, reject) => {
    const child = spawn(ffmpeg, ["-version"], {
      stdio: ["ignore", "ignore", "ignore"],
      windowsHide: true,
    });
    child.on("error", () => reject(new Error("ffmpeg no está disponible.")));
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error("ffmpeg falló al verificar versión."));
    });
  });
}

export { getFfmpegPath };
