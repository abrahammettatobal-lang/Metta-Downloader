import { useState, useEffect, useCallback, useRef } from "react";
import type { ProgressResponse } from "@/lib/types";

interface UseJobStatusOptions {
  jobId: string | null;
  enabled?: boolean;
  interval?: number;
  onSuccess?: (data: ProgressResponse) => void;
  onError?: (error: string) => void;
}

/**
 * Hook para realizar polling del estado de un trabajo de descarga
 */
export function useJobStatus({
  jobId,
  enabled = true,
  interval = 2000,
  onSuccess,
  onError,
}: UseJobStatusOptions) {
  const [data, setData] = useState<ProgressResponse | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const fetchStatus = useCallback(async () => {
    if (!jobId) return;

    try {
      const res = await fetch(`/api/download/progress?id=${jobId}`);
      if (!res.ok) throw new Error("Error al obtener progreso");

      const json = (await res.json()) as ProgressResponse;
      setData(json);

      if (json.status === "ready") {
        setIsPolling(false);
        onSuccess?.(json);
        return;
      }

      if (json.status === "error") {
        setIsPolling(false);
        onError?.(json.error || "Error desconocido");
        return;
      }

      // Continuar polling si sigue activo
      if (enabled) {
        timerRef.current = setTimeout(fetchStatus, interval);
      }
    } catch (err) {
      setIsPolling(false);
      const msg = err instanceof Error ? err.message : String(err);
      onError?.(msg);
    }
  }, [jobId, enabled, interval, onSuccess, onError]);

  useEffect(() => {
    if (enabled && jobId && !data && !isPolling) {
      setIsPolling(true);
      fetchStatus();
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [enabled, jobId, data, isPolling, fetchStatus]);

  const reset = () => {
    setData(null);
    setIsPolling(false);
    if (timerRef.current) clearTimeout(timerRef.current);
  };

  return {
    data,
    isPolling,
    reset,
    progress: data?.progress ?? 0,
    status: data?.status ?? "idle",
  };
}
