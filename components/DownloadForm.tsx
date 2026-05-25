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
    <div className="space-y-6">
      <div className="space-y-2">
        <label htmlFor="video-input" className="text-sm font-medium text-muted-foreground">
          URL o nombre del video
        </label>
        <Input
          id="video-input"
          placeholder="Pega una URL de YouTube o escribe el nombre del video"
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !loading) onSearch();
          }}
          disabled={loading}
        />
      </div>

      <div className="space-y-2">
        <span className="text-sm font-medium text-muted-foreground">Formato</span>
        <FormatSelector value={format} onChange={onFormatChange} disabled={loading} />
      </div>

      <Button
        size="lg"
        className="w-full"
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
