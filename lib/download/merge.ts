import { spawn } from "child_process";
import fs from "fs/promises";
import path from "path";
import { getFfmpegPath } from "../binaries";
import { convertToMp3 } from "../ffmpeg";

function runFfmpeg(args: string[]): Promise<void> {
  const ffmpeg = getFfmpegPath();

  return new Promise((resolve, reject) => {
    const child = spawn(ffmpeg, args, {
      stdio: ["ignore", "ignore", "pipe"],
      windowsHide: true,
    });

    let stderr = "";
    child.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(stderr.slice(-300) || "ffmpeg falló"));
    });
  });
}

export async function mergeVideoAudio(
  videoPath: string,
  audioPath: string,
  outputPath: string
): Promise<void> {
  await runFfmpeg([
    "-y",
    "-i",
    videoPath,
    "-i",
    audioPath,
    "-c",
    "copy",
    "-movflags",
    "+faststart",
    outputPath,
  ]);
}

export async function finalizeDownload(options: {
  format: "mp3" | "mp4";
  outputPath: string;
  tempPaths: string[];
  onProgress?: (pct: number) => void;
  onLog?: (line: string) => void;
}): Promise<void> {
  const { format, outputPath, tempPaths, onProgress, onLog } = options;

  if (format === "mp3") {
    const audioTemp = tempPaths[0];
    onLog?.("Convirtiendo a MP3...");
    onProgress?.(92);
    await convertToMp3(audioTemp, outputPath);
    await fs.unlink(audioTemp).catch(() => {});
    return;
  }

  if (tempPaths.length === 2) {
    onLog?.("Combinando video y audio...");
    onProgress?.(90);
    await mergeVideoAudio(tempPaths[0], tempPaths[1], outputPath);
    await Promise.all(tempPaths.map((p) => fs.unlink(p).catch(() => {})));
    return;
  }

  if (tempPaths.length === 1 && path.resolve(tempPaths[0]) !== path.resolve(outputPath)) {
    await fs.rename(tempPaths[0], outputPath).catch(async () => {
      await fs.copyFile(tempPaths[0], outputPath);
      await fs.unlink(tempPaths[0]).catch(() => {});
    });
  }
}
