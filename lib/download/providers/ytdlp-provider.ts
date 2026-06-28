import { checkYtDlp, downloadWithYtDlp } from "../../ytdlp-runner";
import type {
  DownloadCallbacks,
  DownloadContext,
  DownloadProvider,
  ProviderResult,
} from "../types";
import { isProviderEnabled } from "../config";

export class YtDlpProvider implements DownloadProvider {
  id = "ytdlp" as const;

  isEnabled(): boolean {
    return isProviderEnabled("ytdlp");
  }

  canHandle(): boolean {
    return true;
  }

  async resolveStream(
    ctx: DownloadContext,
    callbacks: DownloadCallbacks
  ): Promise<ProviderResult> {
    const { videoUrl, format } = ctx;
    const { onLog } = callbacks;

    await checkYtDlp();
    onLog?.("yt-dlp: iniciando descarga...");

    return {
      providerId: "ytdlp",
      providerLabel: "yt-dlp",
      source: {
        kind: "direct",
        run: async (out, cb) => {
          await downloadWithYtDlp({
            videoUrl,
            format,
            outputPath: out,
            onProgress: cb.onProgress ?? (() => {}),
            onLog: cb.onLog ?? (() => {}),
          });
        },
      },
    };
  }
}
