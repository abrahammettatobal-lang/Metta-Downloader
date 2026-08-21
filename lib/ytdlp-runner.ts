import { spawn, type ChildProcess } from "child_process";
import path from "path";
import { getFfmpegPath, getYtDlpPath } from "./binaries";
import { getYoutubeCookiesPath } from "./cookies";
import { YtDlpError } from "./errors";
import type { DownloadFormat } from "./types";

/** Prefer default yt-dlp clients (visionos, etc.). Forced android_vr/ios often 403 without PO tokens. */
const CLIENT_CHAINS = [
  "", // default: let yt-dlp choose (currently works best locally)
  "visionos,tv,web",
  "tv,web,mweb",
  "web,mweb",
] as const;

function stripAnsi(text: string): string {
  return text.replace(/\x1b\[[0-9;]*m/g, "");
}

function parseProgressLine(line: string): number | null {
  const clean = stripAnsi(line);
  const downloadMatch = clean.match(/\[download\]\s*(\d+(?:\.\d+)?)%/);
  const extractMatch = clean.match(/\[ExtractAudio\]\s*(\d+(?:\.\d+)?)%/);
  if (downloadMatch) return parseFloat(downloadMatch[1]);
  if (extractMatch) return parseFloat(extractMatch[1]);
  if (clean.includes("[Merger]")) return 95;
  return null;
}

class OutputLineParser {
  private buffer = "";

  feed(chunk: string, onLine: (line: string) => void): void {
    this.buffer += chunk;
    const parts = this.buffer.split(/[\r\n]/);
    this.buffer = parts.pop() ?? "";
    for (const part of parts) {
      if (part.trim()) onLine(part);
    }
  }

  flush(onLine: (line: string) => void): void {
    if (this.buffer.trim()) onLine(this.buffer);
    this.buffer = "";
  }
}

function isBotOrSignInBlock(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    lower.includes("sign in to confirm") ||
    lower.includes("confirm you're not") ||
    lower.includes("confirm you’re not") ||
    lower.includes("not a bot") ||
    lower.includes("bot detection") ||
    lower.includes("http error 403") ||
    lower.includes("this content isn't available")
  );
}

function parseYtDlpError(stderr: string, stdout: string): YtDlpError {
  const text = `${stderr}\n${stdout}`.toLowerCase();

  if (isBotOrSignInBlock(text)) {
    return new YtDlpError(
      "YouTube bloqueó la descarga. Prueba otro video o más tarde.",
      "BOT_BLOCKED"
    );
  }
  if (text.includes("private video") || text.includes("private")) {
    return new YtDlpError("Este video es privado o no está disponible.", "PRIVATE_VIDEO");
  }
  if (text.includes("live event") || text.includes("is live")) {
    return new YtDlpError("Los directos en vivo no están soportados.", "LIVE_NOT_SUPPORTED");
  }
  if (
    text.includes("requested format is not available") ||
    text.includes("no video formats")
  ) {
    return new YtDlpError(
      "No hay formatos disponibles para este video con la configuración actual.",
      "FORMAT_UNAVAILABLE"
    );
  }
  if (text.includes("unavailable") || text.includes("not available")) {
    return new YtDlpError("El video no está disponible o fue eliminado.", "UNAVAILABLE");
  }

  const lastLine =
    `${stderr}\n${stdout}`
      .split(/[\r\n]/)
      .map((l) => stripAnsi(l).trim())
      .filter(Boolean)
      .pop() ?? "Error al descargar el video.";

  return new YtDlpError(lastLine, "DOWNLOAD_ERROR");
}

function buildFormatArgs(format: DownloadFormat): string[] {
  if (format === "mp3") {
    return [
      "-f",
      "bestaudio/best",
      "-x",
      "--audio-format",
      "mp3",
      "--audio-quality",
      "0",
    ];
  }
  return [
    "-f",
    "bestvideo[ext=mp4]+bestaudio[ext=m4a]/bestvideo+bestaudio/best[ext=mp4]/best",
  ];
}

function buildBaseArgs(outputPath: string, clientChain: string): string[] {
  const ffmpegDir = path.dirname(getFfmpegPath());
  const nodePath = process.execPath;

  const args = [
    "--no-playlist",
    "--no-warnings",
    "--newline",
    "--progress",
    "--no-color",
    "--ffmpeg-location",
    ffmpegDir,
    "--js-runtimes",
    `node:${nodePath}`,
    "--remote-components",
    "ejs:github",
    "-o",
    outputPath,
  ];

  if (clientChain.trim()) {
    args.push("--extractor-args", `youtube:player_client=${clientChain}`);
  }

  const cookiesPath = getYoutubeCookiesPath();
  if (cookiesPath) {
    args.push("--cookies", cookiesPath);
  }

  return args;
}

function runYtDlpAttempt(options: {
  videoUrl: string;
  format: DownloadFormat;
  outputPath: string;
  clientChain: string;
  onProgress: (pct: number) => void;
  onLog: (line: string) => void;
}): Promise<{ code: number; stdout: string; stderr: string }> {
  const { videoUrl, format, outputPath, clientChain, onProgress, onLog } = options;
  const ytDlp = getYtDlpPath();
  const args = [
    ...buildBaseArgs(outputPath, clientChain),
    ...buildFormatArgs(format),
    videoUrl,
  ];

  return new Promise((resolve, reject) => {
    let child: ChildProcess;
    try {
      child = spawn(ytDlp, args, {
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true,
      });
    } catch {
      reject(
        new YtDlpError(
          "No se pudo ejecutar yt-dlp. Ejecuta npm install.",
          "YTDLP_NOT_FOUND"
        )
      );
      return;
    }

    const parser = new OutputLineParser();
    let stdout = "";
    let stderr = "";

    const handleLine = (line: string) => {
      const clean = stripAnsi(line).trim();
      if (!clean) return;

      if (clean.startsWith("[") || clean.includes("Downloading")) {
        onLog(clean);
      }

      const pct = parseProgressLine(clean);
      if (pct !== null) {
        onProgress(pct);
      }
    };

    child.stdout?.on("data", (chunk: Buffer) => {
      const text = chunk.toString();
      stdout += text;
      parser.feed(text, handleLine);
    });

    child.stderr?.on("data", (chunk: Buffer) => {
      const text = chunk.toString();
      stderr += text;
      parser.feed(text, handleLine);
    });

    child.on("error", () => {
      reject(
        new YtDlpError(
          "No se pudo ejecutar yt-dlp. Ejecuta npm install.",
          "YTDLP_NOT_FOUND"
        )
      );
    });

    child.on("close", (code) => {
      parser.flush(handleLine);
      resolve({ code: code ?? 1, stdout, stderr });
    });
  });
}

function isRetriableError(err: YtDlpError): boolean {
  return (
    err.code === "BOT_BLOCKED" ||
    err.code === "FORMAT_UNAVAILABLE" ||
    err.code === "DOWNLOAD_ERROR"
  );
}

export async function downloadWithYtDlp(options: {
  videoUrl: string;
  format: DownloadFormat;
  outputPath: string;
  onProgress: (pct: number) => void;
  onLog: (line: string) => void;
}): Promise<void> {
  const { videoUrl, format, outputPath, onProgress, onLog } = options;
  let lastError: YtDlpError | null = null;

  for (let i = 0; i < CLIENT_CHAINS.length; i++) {
    const chain = CLIENT_CHAINS[i];
    if (i > 0) {
      onLog(
        chain
          ? `Reintentando con clientes: ${chain}`
          : "Reintentando con clientes por defecto..."
      );
    } else {
      onLog(chain ? `yt-dlp clientes: ${chain}` : "yt-dlp: clientes por defecto");
    }

    const result = await runYtDlpAttempt({
      videoUrl,
      format,
      outputPath,
      clientChain: chain,
      onProgress,
      onLog,
    });

    if (result.code === 0) {
      onProgress(100);
      return;
    }

    const err = parseYtDlpError(result.stderr, result.stdout);
    lastError = err;

    if (i < CLIENT_CHAINS.length - 1 && isRetriableError(err)) {
      continue;
    }
    throw err;
  }

  throw lastError ?? new YtDlpError("Error al descargar el video.", "DOWNLOAD_ERROR");
}

export async function checkYtDlp(): Promise<void> {
  getYtDlpPath();
}
