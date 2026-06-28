import type { DownloadFormat, VideoMetadata } from "../types";

export type ProviderId = "innertube" | "piped" | "invidious" | "ytdlp" | "cobalt";

export interface DownloadContext {
  videoId: string;
  format: DownloadFormat;
  metadata: VideoMetadata;
  outputPath: string;
  videoUrl: string;
}

export interface DownloadCallbacks {
  onProgress?: (pct: number) => void;
  onLog?: (line: string) => void;
}

export type StreamSource =
  | { kind: "url"; url: string }
  | { kind: "split"; videoUrl: string; audioUrl: string }
  | { kind: "webstream"; stream: ReadableStream<Uint8Array>; tempExt?: string }
  | {
      kind: "direct";
      run: (outputPath: string, callbacks: DownloadCallbacks) => Promise<void>;
    };

export interface ProviderResult {
  providerId: ProviderId;
  providerLabel: string;
  source: StreamSource;
}

export interface DownloadProvider {
  id: ProviderId;
  isEnabled(): boolean;
  canHandle(ctx: DownloadContext): boolean;
  resolveStream(ctx: DownloadContext, callbacks: DownloadCallbacks): Promise<ProviderResult>;
}

export interface OrchestratorResult {
  providerId: ProviderId;
  providerLabel: string;
}
