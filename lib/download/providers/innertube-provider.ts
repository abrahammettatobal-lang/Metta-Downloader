import { YtDlpError } from "../../errors";
import { getInnertube } from "../../youtube-client";
import type {
  DownloadCallbacks,
  DownloadContext,
  DownloadProvider,
  ProviderResult,
} from "../types";
import { isProviderEnabled } from "../config";

type InnerTubeClient =
  | "IOS"
  | "WEB"
  | "MWEB"
  | "ANDROID"
  | "TV_EMBEDDED"
  | "WEB_EMBEDDED";

const DOWNLOAD_CLIENTS: InnerTubeClient[] = [
  "IOS",
  "ANDROID",
  "WEB",
  "TV_EMBEDDED",
  "WEB_EMBEDDED",
  "MWEB",
];

export class InnertubeProvider implements DownloadProvider {
  id = "innertube" as const;

  isEnabled(): boolean {
    return isProviderEnabled("innertube");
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
    const yt = await getInnertube();
    let lastError: unknown;

    const qualities =
      format === "mp4" ? (["720p", "480p", "360p", "best"] as const) : (["best"] as const);

    for (const client of DOWNLOAD_CLIENTS) {
      for (const quality of qualities) {
        try {
          onLog?.(`Innertube: probando ${client} (${quality})...`);

          const downloadOptions =
            format === "mp3"
              ? { type: "audio" as const, quality, client }
              : { type: "video+audio" as const, quality, client };

          const stream = await yt.download(videoId, downloadOptions);

          return {
            providerId: "innertube",
            providerLabel: `innertube (${client})`,
            source: { kind: "webstream", stream, tempExt: ".bin" },
          };
        } catch (err) {
          lastError = err;
          onLog?.(
            `Innertube ${client}/${quality}: ${
              err instanceof Error ? err.message.slice(0, 100) : String(err)
            }`
          );
        }
      }
    }

    throw new YtDlpError(
      lastError instanceof Error
        ? lastError.message.slice(0, 200)
        : "Innertube no pudo obtener el stream.",
      "UNAVAILABLE"
    );
  }
}
