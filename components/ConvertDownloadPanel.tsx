"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProgressPanel } from "@/components/ProgressPanel";
import type { DownloadFormat, ProgressResponse, VideoMetadata } from "@/lib/types";
import { useHistory } from "@/hooks/use-history";

interface ConvertDownloadPanelProps {
  videoId: string;
  format: DownloadFormat;
  title: string;
  channel?: string;
  thumbnail?: string;
  duration?: number;
}

function createPendingProgress(jobId: string): ProgressResponse {
  return {
    id: jobId,
    status: "fetching_metadata",
    progress: 0,
    logs: ["Iniciando descarga..."],
    error: null,
    fileName: null,
    fileSize: null,
    savePath: null,
    providerUsed: null,
  };
}

function buildMetadata(props: ConvertDownloadPanelProps): VideoMetadata {
  return {
    id: props.videoId,
    title: props.title,
    thumbnail: props.thumbnail ?? `https://i.ytimg.com/vi/${props.videoId}/hqdefault.jpg`,
    duration: props.duration ?? 0,
    channel: props.channel ?? "YouTube",
    url: `https://www.youtube.com/watch?v=${props.videoId}`,
    isLive: false,
  };
}

export function ConvertDownloadPanel(props: ConvertDownloadPanelProps) {
  const { format, videoId, title, channel, thumbnail, duration } = props;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [progress, setProgress] = useState<ProgressResponse | null>(null);
  const [polling, setPolling] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { addToHistory } = useHistory();

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    setPolling(false);
  }, []);

  const startPolling = useCallback(
    (id: string) => {
      stopPolling();
      setPolling(true);

      const fetchProgress = async () => {
        try {
          const res = await fetch(`/api/progress?id=${encodeURIComponent(id)}`);
          const data = await res.json();
          if (!res.ok) {
            if (res.status === 404) {
              setProgress({
                id,
                status: "error",
                progress: 0,
                logs: [],
                error:
                  "No se pudo seguir el progreso en el servidor. Si usas Vercel Hobby, las descargas pueden no completarse; Railway es más fiable.",
                fileName: null,
                fileSize: null,
                savePath: null,
                providerUsed: null,
              });
              setError("No se encontró el trabajo de descarga en el servidor.");
            } else {
              setError(data.error ?? "Error al obtener progreso.");
            }
            stopPolling();
            setLoading(false);
            return;
          }
          setProgress(data as ProgressResponse);
          if (data.status === "ready") {
            stopPolling();
            setLoading(false);
            // Guardar en el historial cuando esté listo
            addToHistory({
              videoId,
              title,
              channel: channel ?? "YouTube",
              thumbnail: thumbnail ?? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
              duration: duration ?? 0,
              format,
            });
          } else if (["error", "expired"].includes(data.status)) {
            stopPolling();
            setLoading(false);
          }
        } catch {
          setError("No se pudo conectar con el servidor.");
          stopPolling();
          setLoading(false);
        }
      };

      fetchProgress();
      pollRef.current = setInterval(fetchProgress, 1000);
    },
    [stopPolling, addToHistory, videoId, title, channel, thumbnail, duration, format]
  );

  useEffect(() => () => stopPolling(), [stopPolling]);

  const handleDownload = async () => {
    setError(null);
    setLoading(true);
    setProgress(null);

    try {
      const res = await fetch("/api/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          format,
          metadata: buildMetadata(props),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Error al iniciar la descarga.");
        setLoading(false);
        return;
      }
      setJobId(data.jobId);
      setProgress(createPendingProgress(data.jobId));
      startPolling(data.jobId);
    } catch {
      setError("No se pudo iniciar la descarga.");
      setLoading(false);
    }
  };

  const handleSaveFile = async () => {
    if (!jobId) return;
    setError(null);

    try {
      const res = await fetch(`/api/file/${jobId}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "No se pudo descargar el archivo.");
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = progress?.fileName ?? `descarga.${format}`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("No se pudo descargar el archivo.");
    }
  };

  return (
    <div className="space-y-4">
      <Button
        size="lg"
        className="w-full btn-meet font-display text-[15px] h-12"
        disabled={loading}
        onClick={handleDownload}
      >
        {loading ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            Preparando...
          </>
        ) : (
          <>
            <Download className="h-5 w-5" />
            Descargar {format.toUpperCase()}
          </>
        )}
      </Button>

      {error && (
        <div
          className="rounded-xl px-4 py-3 text-sm"
          style={{
            background: "rgba(176,112,96,0.12)",
            border: "1px solid rgba(176,112,96,0.35)",
            color: "#8f4a3a",
          }}
        >
          {error}
        </div>
      )}

      {(progress || loading) && (
        <ProgressPanel
          progress={progress}
          polling={polling}
          pending={loading && !progress}
          onDownloadFile={handleSaveFile}
        />
      )}
    </div>
  );
}
