"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DownloadForm } from "@/components/DownloadForm";
import { SearchResults } from "@/components/SearchResults";
import { VideoPreview } from "@/components/VideoPreview";
import { ProgressPanel } from "@/components/ProgressPanel";
import type {
  DownloadFormat,
  ProgressResponse,
  VideoMetadata,
} from "@/lib/types";

export default function HomePage() {
  const [input, setInput] = useState("");
  const [format, setFormat] = useState<DownloadFormat>("mp4");
  const [results, setResults] = useState<VideoMetadata[]>([]);
  const [selected, setSelected] = useState<VideoMetadata | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [downloadLoading, setDownloadLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [progress, setProgress] = useState<ProgressResponse | null>(null);
  const [polling, setPolling] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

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
              setProgress((prev) =>
                prev ? { ...prev, status: "expired", error: "La descarga expiró." } : prev
              );
            } else {
              setError(data.error ?? "Error al obtener progreso.");
            }
            stopPolling();
            setDownloadLoading(false);
            return;
          }
          setProgress(data as ProgressResponse);
          if (["ready", "error", "expired"].includes(data.status)) {
            stopPolling();
            setDownloadLoading(false);
          }
        } catch {
          setError("No se pudo conectar con el servidor.");
          stopPolling();
        }
      };

      fetchProgress();
      pollRef.current = setInterval(fetchProgress, 1000);
    },
    [stopPolling]
  );

  useEffect(() => {
    return () => stopPolling();
  }, [stopPolling]);

  const handleSearch = async () => {
    setError(null);
    setResults([]);
    setSelected(null);
    setJobId(null);
    setProgress(null);
    setSearchLoading(true);

    try {
      const res = await fetch("/api/metadata", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: input.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Error al buscar el video.");
        return;
      }
      const found = data.results as VideoMetadata[];
      setResults(found);
      setSelected(found[0] ?? null);
    } catch {
      setError("No se pudo conectar con el servidor. ¿Está corriendo la app?");
    } finally {
      setSearchLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!selected) return;

    setError(null);
    setDownloadLoading(true);
    setProgress(null);

    try {
      const res = await fetch("/api/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          format,
          metadata: selected,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Error al iniciar la descarga.");
        setDownloadLoading(false);
        return;
      }
      setJobId(data.jobId);
      startPolling(data.jobId);
    } catch {
      setError("No se pudo iniciar la descarga.");
      setDownloadLoading(false);
    }
  };

  const handleSaveFile = () => {
    if (!jobId) return;
    window.location.href = `/api/file/${jobId}`;
  };

  return (
    <main className="min-h-screen px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-2xl space-y-8">
        <header className="text-center space-y-2">
          <div className="inline-flex items-center justify-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1 text-sm text-primary mb-2">
            <Download className="h-4 w-4" />
            YouTube · MP3 / MP4
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Metta Downloader</h1>
          <p className="text-muted-foreground max-w-md mx-auto">
            Descarga videos o audio de YouTube.
          </p>
        </header>

        <Card className="glass border-white/10">
          <CardHeader>
            <CardTitle>Buscar contenido</CardTitle>
            <CardDescription>
              Pega una URL o escribe el nombre del video que deseas descargar.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <DownloadForm
              input={input}
              format={format}
              loading={searchLoading || downloadLoading}
              onInputChange={setInput}
              onFormatChange={setFormat}
              onSearch={handleSearch}
            />

            {error && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {error}
              </div>
            )}
          </CardContent>
        </Card>

        {results.length > 0 && (
          <Card className="glass border-white/10">
            <CardHeader>
              <CardTitle>Resultados</CardTitle>
              <CardDescription>Selecciona el video que deseas descargar.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <SearchResults
                results={results}
                selectedId={selected?.id ?? null}
                onSelect={setSelected}
              />

              {selected && (
                <>
                  <VideoPreview metadata={selected} format={format} />
                  <Button
                    size="lg"
                    className="w-full"
                    disabled={downloadLoading}
                    onClick={handleDownload}
                  >
                    {downloadLoading ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Descargando...
                      </>
                    ) : (
                      <>
                        <Download className="h-5 w-5" />
                        Descargar
                      </>
                    )}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {(progress || downloadLoading) && (
          <ProgressPanel
            progress={progress}
            polling={polling}
            onDownloadFile={handleSaveFile}
          />
        )}

        <footer className="text-center text-xs text-muted-foreground pb-4">
          Funciona desde cualquier navegador.
        </footer>
      </div>
    </main>
  );
}
