"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormatSelector } from "@/components/FormatSelector";
import type { DownloadFormat } from "@/lib/types";
import { Loader2, Search } from "lucide-react";

interface DownloadFormProps {
  input: string;
  format: DownloadFormat;
  loading: boolean;
  onInputChange: (value: string) => void;
  onFormatChange: (format: DownloadFormat) => void;
  onSearch: () => void;
}

export function DownloadForm({
  input,
  format,
  loading,
  onInputChange,
  onFormatChange,
  onSearch,
}: DownloadFormProps) {
  return (
    <div className="flex flex-col gap-5">
      <div className="field flex flex-col gap-1.5">
        <label htmlFor="video-input" className="font-mono-label" style={{ color: "var(--meet-muted)" }}>
          URL o nombre del video
        </label>
        <Input
          id="video-input"
          placeholder="URL de YouTube, Shorts (youtube.com/shorts/...) o nombre"
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !loading) onSearch();
          }}
          disabled={loading}
          className="meet-input h-12 text-sm"
        />
      </div>

      <div className="field flex flex-col gap-1.5">
        <span className="font-mono-label" style={{ color: "var(--meet-muted)" }}>
          Formato
        </span>
        <FormatSelector value={format} onChange={onFormatChange} disabled={loading} />
      </div>

      <Button
        size="lg"
        className="w-full btn-meet font-display text-[15px] h-12"
        onClick={onSearch}
        disabled={loading || !input.trim()}
      >
        {loading ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            Buscando...
          </>
        ) : (
          <>
            <Search className="h-5 w-5" />
            Buscar
          </>
        )}
      </Button>
    </div>
  );
}
