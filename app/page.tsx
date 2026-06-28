"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { DownloadForm } from "@/components/DownloadForm";
import { FeatureHighlights } from "@/components/FeatureHighlights";
import { HowItWorks } from "@/components/HowItWorks";
import { SearchResults } from "@/components/SearchResults";
import { TrustBanner } from "@/components/TrustBanner";
import { VideoPreview } from "@/components/VideoPreview";
import { DownloadHistory } from "@/components/DownloadHistory";
import { Button } from "@/components/ui/button";
import type { DownloadFormat, VideoMetadata } from "@/lib/types";

export default function HomePage() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [format, setFormat] = useState<DownloadFormat>("mp4");
  const [results, setResults] = useState<VideoMetadata[]>([]);
  const [selected, setSelected] = useState<VideoMetadata | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async () => {
    setError(null);
    setResults([]);
    setSelected(null);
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

  const handleDownload = () => {
    if (!selected) return;

    const params = new URLSearchParams({
      format,
      title: selected.title,
      thumb: selected.thumbnail ?? "",
      channel: selected.channel,
      duration: String(selected.duration ?? 0),
    });
    router.push(`/convert/${selected.id}?${params.toString()}`);
  };

  return (
    <AppShell
      title="Bienvenido"
      subtitle="Pega una URL o busca por nombre para descargar audio o video de YouTube."
    >
      <div className="flex flex-col gap-6">
        <TrustBanner />

        <FeatureHighlights />

        <div className="meet-card p-5">
          <p className="font-mono-label mb-4" style={{ color: "var(--meet-muted)" }}>
            Buscar contenido
          </p>
          <DownloadForm
            input={input}
            format={format}
            loading={searchLoading}
            onInputChange={setInput}
            onFormatChange={setFormat}
            onSearch={handleSearch}
          />
        </div>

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

        {results.length > 0 && (
          <div className="meet-card p-5 space-y-5">
            <div>
              <p className="font-mono-label mb-1" style={{ color: "var(--meet-muted)" }}>
                Resultados
              </p>
              <p className="text-sm" style={{ color: "var(--meet-muted)" }}>
                {results.length} encontrado{results.length !== 1 ? "s" : ""}
              </p>
            </div>

            <SearchResults
              results={results}
              selectedId={selected?.id ?? null}
              onSelect={setSelected}
            />

            {selected && (
              <div className="space-y-4 pt-2 border-t" style={{ borderColor: "var(--meet-border)" }}>
                <VideoPreview metadata={selected} format={format} />
                <Button
                  size="lg"
                  className="w-full btn-meet font-display text-[15px] h-12"
                  onClick={handleDownload}
                >
                  Descargar {format.toUpperCase()}
                </Button>
              </div>
            )}
          </div>
        )}

        <DownloadHistory />

        {results.length === 0 && !searchLoading && <HowItWorks />}
      </div>
    </AppShell>
  );
}
