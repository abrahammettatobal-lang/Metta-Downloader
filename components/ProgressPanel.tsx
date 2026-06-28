"use client";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatBytes } from "@/lib/utils";
import type { JobStatus, ProgressResponse } from "@/lib/types";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FolderOpen,
  Loader2,
} from "lucide-react";

interface ProgressPanelProps {
  progress: ProgressResponse | null;
  polling: boolean;
  pending?: boolean;
  onDownloadFile: () => void;
}

const statusLabels: Record<JobStatus, string> = {
  idle: "En espera",
  fetching_metadata: "Preparando descarga",
  downloading: "Descargando",
  converting: "Convirtiendo audio",
  ready: "Listo",
  error: "Error",
  expired: "Expirado",
};

export function ProgressPanel({
  progress,
  polling,
  pending = false,
  onDownloadFile,
}: ProgressPanelProps) {
  if (!progress) {
    if (!pending) return null;

    return (
      <div
        className="space-y-4 rounded-xl border p-5"
        style={{
          background: "rgba(61,52,37,0.03)",
          borderColor: "var(--meet-border)",
        }}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <span className="font-medium">Preparando descarga...</span>
          </div>
          <span className="text-sm text-muted-foreground">0%</span>
        </div>
        <Progress value={3} className="h-2" />
        <p className="text-xs text-center text-muted-foreground animate-pulse-glow">
          Conectando con el servidor...
        </p>
      </div>
    );
  }

  const isReady = progress.status === "ready";
  const isError = progress.status === "error" || progress.status === "expired";
  const isActive = ["idle", "downloading", "converting", "fetching_metadata"].includes(
    progress.status
  );

  return (
    <div
      className="space-y-4 rounded-xl border p-5"
      style={{
        background: "rgba(61,52,37,0.03)",
        borderColor: "var(--meet-border)",
      }}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {isReady ? (
            <CheckCircle2 className="h-5 w-5 text-green-400" />
          ) : isError ? (
            <AlertCircle className="h-5 w-5 text-destructive" />
          ) : (
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          )}
          <span className="font-medium">{statusLabels[progress.status]}</span>
        </div>
        {(isActive || isReady) && (
          <span className="text-sm text-muted-foreground tabular-nums">
            {isActive && progress.progress < 1 ? "Preparando..." : `${Math.round(progress.progress)}%`}
          </span>
        )}
      </div>

      {(isActive || isReady) && (
        <Progress
          value={isReady ? 100 : Math.max(progress.progress, isActive && progress.progress < 1 ? 3 : 0)}
          className="h-2"
        />
      )}

      {isError && progress.error && (
        <p className="text-sm text-destructive">{progress.error}</p>
      )}

      {isReady && progress.providerUsed && (
        <p className="text-xs" style={{ color: "var(--meet-muted)" }}>
          Descargado vía {progress.providerUsed}
        </p>
      )}

      {isReady && progress.savePath && (
        <div className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-sm">
          <FolderOpen className="h-4 w-4 shrink-0 mt-0.5 text-primary" />
          <div>
            <p className="text-muted-foreground">Archivo guardado en:</p>
            <p className="font-mono text-xs break-all mt-1">{progress.savePath}</p>
            {progress.fileName && progress.fileSize != null && (
              <p className="text-muted-foreground mt-1">
                {progress.fileName} · {formatBytes(progress.fileSize)}
              </p>
            )}
          </div>
        </div>
      )}

      {progress.logs.length > 0 && (
        <div className="max-h-28 overflow-y-auto rounded-lg bg-black/30 p-3 font-mono text-xs text-muted-foreground space-y-1">
          {progress.logs.map((log, i) => (
            <p key={i} className="truncate">
              {log}
            </p>
          ))}
        </div>
      )}

      {isReady && (
        <Button size="lg" className="w-full" onClick={onDownloadFile}>
          <Download className="h-5 w-5" />
          Guardar archivo
        </Button>
      )}

      {polling && !isReady && !isError && (
        <p className="text-xs text-center text-muted-foreground animate-pulse-glow">
          Actualizando progreso en tiempo real...
        </p>
      )}
    </div>
  );
}
