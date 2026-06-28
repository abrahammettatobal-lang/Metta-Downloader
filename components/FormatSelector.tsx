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
  { id: "mp3", label: "MP3", description: "Solo audio", icon: Music },
  { id: "mp4", label: "MP4", description: "Video completo", icon: FileVideo },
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
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b7355]/30",
              selected
                ? "border-[#8b7355]/50 bg-[rgba(139,115,85,0.12)]"
                : "border-[var(--meet-border)] bg-[var(--meet-surface)] hover:border-[rgba(61,52,37,0.25)]",
              disabled && "opacity-50 cursor-not-allowed"
            )}
          >
            <Icon
              className={cn("h-5 w-5", selected ? "text-[#8b7355]" : "text-[var(--meet-muted)]")}
            />
            <span className="font-display text-sm font-semibold">{format.label}</span>
            <span className="text-xs" style={{ color: "var(--meet-muted)" }}>
              {format.description}
            </span>
          </button>
        );
      })}
    </div>
  );
}
