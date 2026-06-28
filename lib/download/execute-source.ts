import fs from "fs/promises";
import path from "path";
import type { DownloadFormat } from "../types";
import { finalizeDownload } from "./merge";
import { downloadUrlToFile, writeWebStreamToFile } from "./stream-fetcher";
import type { DownloadCallbacks, StreamSource } from "./types";

export async function executeStreamSource(
  source: StreamSource,
  format: DownloadFormat,
  outputPath: string,
  callbacks: DownloadCallbacks
): Promise<void> {
  const { onProgress, onLog } = callbacks;
  const jobDir = path.dirname(outputPath);
  const jobId = path.basename(outputPath, path.extname(outputPath));

  if (source.kind === "direct") {
    await source.run(outputPath, callbacks);
    onProgress?.(100);
    return;
  }

  if (source.kind === "webstream") {
    const tempPath = outputPath.replace(/\.(mp3|mp4)$/i, `.tmp${source.tempExt ?? ".bin"}`);
    await writeWebStreamToFile(source.stream, tempPath, onProgress);
    await finalizeDownload({
      format,
      outputPath,
      tempPaths: [tempPath],
      onProgress,
      onLog,
    });
    onProgress?.(100);
    return;
  }

  if (source.kind === "url") {
    const tempPath =
      format === "mp3"
        ? path.join(jobDir, `${jobId}.tmp.bin`)
        : outputPath.endsWith(".mp4")
          ? outputPath
          : path.join(jobDir, `${jobId}.tmp.mp4`);

    await downloadUrlToFile(source.url, tempPath, onProgress);
    await finalizeDownload({
      format,
      outputPath,
      tempPaths: [tempPath],
      onProgress,
      onLog,
    });
    onProgress?.(100);
    return;
  }

  if (source.kind === "split") {
    const videoTemp = path.join(jobDir, `${jobId}.video.tmp`);
    const audioTemp = path.join(jobDir, `${jobId}.audio.tmp`);

    onLog?.("Descargando pista de video...");
    await downloadUrlToFile(source.videoUrl, videoTemp, (pct) => onProgress?.(pct * 0.45));

    onLog?.("Descargando pista de audio...");
    await downloadUrlToFile(source.audioUrl, audioTemp, (pct) =>
      onProgress?.(45 + pct * 0.4)
    );

    await finalizeDownload({
      format,
      outputPath,
      tempPaths: format === "mp4" ? [videoTemp, audioTemp] : [audioTemp],
      onProgress,
      onLog,
    });
    onProgress?.(100);
    return;
  }

  throw new Error("Tipo de stream no soportado");
}

export async function cleanupTemps(jobDir: string, jobId: string): Promise<void> {
  try {
    const entries = await fs.readdir(jobDir);
    for (const name of entries) {
      if (name.startsWith(jobId) && (name.includes(".tmp") || name.endsWith(".video.tmp") || name.endsWith(".audio.tmp"))) {
        await fs.unlink(path.join(jobDir, name)).catch(() => {});
      }
    }
  } catch {
    // ignore
  }
}
