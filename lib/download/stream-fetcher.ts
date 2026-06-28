import { createWriteStream } from "fs";
import fs from "fs/promises";
import { Readable } from "stream";
import { finished } from "stream/promises";

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function downloadUrlToFile(
  url: string,
  outputPath: string,
  onProgress?: (pct: number) => void
): Promise<void> {
  let lastError: unknown;

  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await sleep(800 * attempt);

    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "*/*",
        },
        redirect: "follow",
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} al descargar stream`);
      }

      const total = Number(response.headers.get("content-length") || 0);
      const body = response.body;

      if (!body) {
        throw new Error("Respuesta vacía del stream");
      }

      const nodeStream = Readable.fromWeb(body as import("stream/web").ReadableStream<Uint8Array>);
      const writer = createWriteStream(outputPath);
      let downloaded = 0;

      nodeStream.on("data", (chunk: Buffer) => {
        downloaded += chunk.length;
        if (onProgress) {
          if (total > 0) {
            onProgress(Math.min(88, (downloaded / total) * 88));
          } else {
            onProgress(Math.min(88, 8 + Math.log10(downloaded + 1) * 12));
          }
        }
      });

      nodeStream.pipe(writer);
      await finished(nodeStream);
      await finished(writer);
      return;
    } catch (err) {
      lastError = err;
      await fs.unlink(outputPath).catch(() => {});
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

export async function writeWebStreamToFile(
  webStream: ReadableStream<Uint8Array>,
  outputPath: string,
  onProgress?: (pct: number) => void
): Promise<void> {
  const nodeStream = Readable.fromWeb(
    webStream as import("stream/web").ReadableStream<Uint8Array>
  );
  const writer = createWriteStream(outputPath);

  let bytes = 0;
  nodeStream.on("data", (chunk: Buffer) => {
    bytes += chunk.length;
    if (onProgress) {
      onProgress(Math.min(88, 8 + Math.log10(bytes + 1) * 12));
    }
  });

  nodeStream.pipe(writer);
  await finished(nodeStream);
  await finished(writer);
}
