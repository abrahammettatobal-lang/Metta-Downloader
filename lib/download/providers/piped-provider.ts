import { YtDlpError } from "../../errors";
import { fetchJson } from "../instance-fetch";
import {
  checkInstanceHealth,
  filterHealthyInstances,
} from "../instances/instance-health";
import { getPipedInstances } from "../instances/piped-registry";
import type {
  DownloadCallbacks,
  DownloadContext,
  DownloadProvider,
  ProviderResult,
} from "../types";
import { isProviderEnabled } from "../config";

interface PipedStream {
  url?: string;
  videoOnly?: boolean;
  bitrate?: number;
  quality?: string;
  mimeType?: string;
}

interface PipedResponse {
  videoStreams?: PipedStream[];
  audioStreams?: PipedStream[];
}

function pickBestCombined(streams: PipedStream[]): PipedStream | null {
  const combined = streams.filter((s) => s.url && !s.videoOnly);
  if (combined.length === 0) return null;
  return combined.sort((a, b) => (b.bitrate ?? 0) - (a.bitrate ?? 0))[0];
}

function pickBestVideoOnly(streams: PipedStream[]): PipedStream | null {
  const videos = streams.filter((s) => s.url && s.videoOnly);
  if (videos.length === 0) return null;
  return videos.sort((a, b) => (b.bitrate ?? 0) - (a.bitrate ?? 0))[0];
}

function pickBestAudio(streams: PipedStream[]): PipedStream | null {
  const audio = streams.filter((s) => s.url);
  if (audio.length === 0) return null;
  return audio.sort((a, b) => (b.bitrate ?? 0) - (a.bitrate ?? 0))[0];
}

export class PipedProvider implements DownloadProvider {
  id = "piped" as const;

  isEnabled(): boolean {
    return isProviderEnabled("piped");
  }

  canHandle(): boolean {
    return true;
  }

  async resolveStream(
    ctx: DownloadContext,
    callbacks: DownloadCallbacks
  ): Promise<ProviderResult> {
    const { videoId, format } = ctx;
    const { onLog } = callbacks;

    const all = await getPipedInstances();
    const instances = await filterHealthyInstances(all, checkInstanceHealth, 12);
    let lastError: unknown;

    if (instances.length === 0) {
      throw new YtDlpError(
        "Ninguna instancia Piped sana disponible ahora.",
        "UNAVAILABLE"
      );
    }

    for (const instance of instances) {
      try {
        onLog?.(`Piped: probando ${instance.name}...`);

        const data = await fetchJson<PipedResponse>(
          `${instance.apiUrl}/streams/${encodeURIComponent(videoId)}`
        );
        const videoStreams = data.videoStreams ?? [];
        const audioStreams = data.audioStreams ?? [];

        if (format === "mp3") {
          const audio = pickBestAudio(audioStreams);
          if (!audio?.url) throw new Error("Sin pista de audio");
          return {
            providerId: "piped",
            providerLabel: `piped (${instance.name})`,
            source: { kind: "url", url: audio.url },
          };
        }

        const combined = pickBestCombined(videoStreams);
        if (combined?.url) {
          return {
            providerId: "piped",
            providerLabel: `piped (${instance.name})`,
            source: { kind: "url", url: combined.url },
          };
        }

        const video = pickBestVideoOnly(videoStreams);
        const audio = pickBestAudio(audioStreams);
        if (video?.url && audio?.url) {
          return {
            providerId: "piped",
            providerLabel: `piped (${instance.name})`,
            source: { kind: "split", videoUrl: video.url, audioUrl: audio.url },
          };
        }

        throw new Error("Sin streams de video disponibles");
      } catch (err) {
        lastError = err;
        onLog?.(
          `Piped ${instance.name}: ${
            err instanceof Error ? err.message.slice(0, 100) : String(err)
          }`
        );
      }
    }

    throw new YtDlpError(
      lastError instanceof Error
        ? `Piped: ${lastError.message.slice(0, 120)}`
        : "Ninguna instancia Piped respondió.",
      "UNAVAILABLE"
    );
  }
}
