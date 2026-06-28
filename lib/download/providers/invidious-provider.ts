import { YtDlpError } from "../../errors";
import {
  checkInvidiousHealth,
  filterHealthyInstances,
} from "../instances/instance-health";
import { getInvidiousInstances } from "../instances/invidious-registry";
import type {
  DownloadCallbacks,
  DownloadContext,
  DownloadProvider,
  ProviderResult,
} from "../types";
import { isProviderEnabled } from "../config";

interface InvidiousFormat {
  url?: string;
  type?: string;
  quality?: string;
  qualityLabel?: string;
  bitrate?: string;
  resolution?: string;
}

interface InvidiousResponse {
  formatStreams?: InvidiousFormat[];
  adaptiveFormats?: InvidiousFormat[];
}

function parseBitrate(fmt: InvidiousFormat): number {
  return Number.parseInt(fmt.bitrate ?? "0", 10) || 0;
}

function isAudioOnly(fmt: InvidiousFormat): boolean {
  const type = (fmt.type ?? "").toLowerCase();
  return type.startsWith("audio/") || !fmt.resolution;
}

function pickBestMuxed(streams: InvidiousFormat[]): InvidiousFormat | null {
  const muxed = streams.filter((s) => s.url && !isAudioOnly(s));
  if (muxed.length === 0) return null;
  return muxed.sort((a, b) => parseBitrate(b) - parseBitrate(a))[0];
}

function pickBestVideo(streams: InvidiousFormat[]): InvidiousFormat | null {
  const videos = streams.filter((s) => s.url && !isAudioOnly(s));
  if (videos.length === 0) return null;
  return videos.sort((a, b) => parseBitrate(b) - parseBitrate(a))[0];
}

function pickBestAudio(streams: InvidiousFormat[]): InvidiousFormat | null {
  const audio = streams.filter((s) => s.url && isAudioOnly(s));
  if (audio.length === 0) return null;
  return audio.sort((a, b) => parseBitrate(b) - parseBitrate(a))[0];
}

export class InvidiousProvider implements DownloadProvider {
  id = "invidious" as const;

  isEnabled(): boolean {
    return isProviderEnabled("invidious");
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

    const all = await getInvidiousInstances();
    const instances = await filterHealthyInstances(all, checkInvidiousHealth, 8);
    let lastError: unknown;

    for (const instance of instances) {
      try {
        onLog?.(`Invidious: probando ${instance.name}...`);

        const res = await fetch(
          `${instance.apiUrl}/api/v1/videos/${encodeURIComponent(videoId)}?local=true`,
          { headers: { Accept: "application/json" } }
        );

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const data = (await res.json()) as InvidiousResponse;
        const formatStreams = data.formatStreams ?? [];
        const adaptiveFormats = data.adaptiveFormats ?? [];
        const allFormats = [...formatStreams, ...adaptiveFormats];

        if (format === "mp3") {
          const audio = pickBestAudio(allFormats);
          if (!audio?.url) throw new Error("Sin pista de audio");
          return {
            providerId: "invidious",
            providerLabel: `invidious (${instance.name})`,
            source: { kind: "url", url: audio.url },
          };
        }

        const muxed = pickBestMuxed(formatStreams.length ? formatStreams : allFormats);
        if (muxed?.url) {
          return {
            providerId: "invidious",
            providerLabel: `invidious (${instance.name})`,
            source: { kind: "url", url: muxed.url },
          };
        }

        const video = pickBestVideo(adaptiveFormats);
        const audio = pickBestAudio(adaptiveFormats);
        if (video?.url && audio?.url) {
          return {
            providerId: "invidious",
            providerLabel: `invidious (${instance.name})`,
            source: { kind: "split", videoUrl: video.url, audioUrl: audio.url },
          };
        }

        throw new Error("Sin streams de video disponibles");
      } catch (err) {
        lastError = err;
        onLog?.(
          `Invidious ${instance.name}: ${
            err instanceof Error ? err.message.slice(0, 80) : String(err)
          }`
        );
      }
    }

    throw new YtDlpError(
      lastError instanceof Error
        ? `Invidious: ${lastError.message.slice(0, 120)}`
        : "Ninguna instancia Invidious respondió.",
      "UNAVAILABLE"
    );
  }
}
