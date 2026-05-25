"use client";

import { cn } from "@/lib/utils";
import type { DownloadFormat } from "@/lib/types";
import { FileVideo, Music } from "lucide-react";

interface FormatSelectorProps {
  value: DownloadFormat;
  onChange: (format: DownloadFormat) => void;
  disabled?: boolean;
}

const formats: { id: DownloadFormat; label: string; description: string; icon: typeof Music }[] = [
  {
    id: "mp3",
    label: "MP3",
    description: "Solo audio",
    icon: Music,
  },
  {
    id: "mp4",
    label: "MP4",
    description: "Video completo",
    icon: FileVideo,
  },
];

export function FormatSelector({ value, onChange, disabled }: FormatSelectorProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {formats.map((format) => {
        const Icon = format.icon;
        const selected = value === format.id;
        return (
          <button
            key={format.id}
            type="button"
            disabled={disabled}
            onClick={() => onChange(format.id)}
            className={cn(
              "flex flex-col items-center gap-2 rounded-xl border p-4 transition-all",
              "hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selected
                ? "border-primary bg-primary/10 shadow-lg shadow-primary/10"
                : "border-border bg-background/30",
              disabled && "opacity-50 cursor-not-allowed"
            )}
          >
            <Icon className={cn("h-6 w-6", selected ? "text-primary" : "text-muted-foreground")} />
            <span className="font-semibold">{format.label}</span>
            <span className="text-xs text-muted-foreground">{format.description}</span>
          </button>
        );
      })}
    </div>
  );
}
