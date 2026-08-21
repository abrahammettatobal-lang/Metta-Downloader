import path from "path";
import { YtDlpError } from "../errors";
import { hasYoutubeCookies } from "../cookies";
import { getProviderOrder } from "./config";
import { executeStreamSource, cleanupTemps } from "./execute-source";
import { InnertubeProvider } from "./providers/innertube-provider";
import { InvidiousProvider } from "./providers/invidious-provider";
import { PipedProvider } from "./providers/piped-provider";
import { YtDlpProvider } from "./providers/ytdlp-provider";
import type {
  DownloadCallbacks,
  DownloadContext,
  DownloadProvider,
  OrchestratorResult,
  ProviderId,
} from "./types";

const PROVIDER_MAP: Record<ProviderId, () => DownloadProvider> = {
  innertube: () => new InnertubeProvider(),
  piped: () => new PipedProvider(),
  invidious: () => new InvidiousProvider(),
  ytdlp: () => new YtDlpProvider(),
  cobalt: () => {
    throw new Error("Cobalt provider not configured");
  },
};

function getOrderedProviders(): DownloadProvider[] {
  const order = getProviderOrder();
  return order
    .map((id) => {
      try {
        const provider = PROVIDER_MAP[id]();
        return provider.isEnabled() ? provider : null;
      } catch {
        return null;
      }
    })
    .filter((p): p is DownloadProvider => p !== null);
}

export async function runDownloadOrchestrator(
  ctx: DownloadContext,
  callbacks: DownloadCallbacks
): Promise<OrchestratorResult> {
  const providers = getOrderedProviders();
  const { onLog } = callbacks;
  const jobId = ctx.outputPath.split(/[/\\]/).pop()?.replace(/\.\w+$/, "") ?? "job";

  if (providers.length === 0) {
    throw new YtDlpError("No hay proveedores de descarga habilitados.", "UNAVAILABLE");
  }

  onLog?.(`Orden de proveedores: ${providers.map((p) => p.id).join(" → ")}`);

  for (const provider of providers) {
    if (!provider.canHandle(ctx)) continue;

    try {
      onLog?.(`Intentando proveedor: ${provider.id}...`);
      const result = await provider.resolveStream(ctx, callbacks);

      if (result.source.kind !== "direct") {
        await executeStreamSource(result.source, ctx.format, ctx.outputPath, callbacks);
      } else {
        await result.source.run(ctx.outputPath, callbacks);
        callbacks.onProgress?.(100);
      }

      onLog?.(`Proveedor: ${result.providerLabel}`);
      return {
        providerId: result.providerId,
        providerLabel: result.providerLabel,
      };
    } catch (err) {
      await cleanupTemps(path.dirname(ctx.outputPath), jobId);
      onLog?.(
        `${provider.id} falló: ${
          err instanceof Error ? err.message.slice(0, 120) : String(err)
        }`
      );
    }
  }

  const onCloud = Boolean(process.env.RAILWAY_ENVIRONMENT || process.env.VERCEL);
  if (hasYoutubeCookies()) {
    throw new YtDlpError(
      "YouTube bloqueó este video. Prueba otro enlace o actualiza data/cookies.txt.",
      "UNAVAILABLE"
    );
  }
  throw new YtDlpError(
    onCloud
      ? "YouTube bloqueó la descarga desde este servidor. Añade cookies en data/cookies.txt o usa un VPS."
      : "YouTube bloqueó la descarga. Actualiza yt-dlp (npm install), reinicia el servidor y, si sigue fallando, exporta cookies a data/cookies.txt.",
    "UNAVAILABLE"
  );
}

export function listProvidersForHealth(): DownloadProvider[] {
  return (["innertube", "piped", "invidious", "ytdlp"] as ProviderId[])
    .map((id) => {
      try {
        return PROVIDER_MAP[id]();
      } catch {
        return null;
      }
    })
    .filter((p): p is DownloadProvider => p !== null);
}

export { getProviderOrder };
