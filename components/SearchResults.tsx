"use client";

import Image from "next/image";
import { cn, formatDuration } from "@/lib/utils";
import type { VideoMetadata } from "@/lib/types";
import { Clock, User } from "lucide-react";

interface SearchResultsProps {
  results: VideoMetadata[];
  selectedId: string | null;
  onSelect: (video: VideoMetadata) => void;
}

export function SearchResults({ results, selectedId, onSelect }: SearchResultsProps) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {results.length} resultado{results.length !== 1 ? "s" : ""} encontrado
        {results.length !== 1 ? "s" : ""}
      </p>
      <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
        {results.map((video, index) => {
          const selected = selectedId === video.id;
          return (
            <button
              key={video.id}
              type="button"
              onClick={() => onSelect(video)}
              className={cn(
                "flex w-full gap-3 rounded-xl border p-3 text-left transition-all",
                "hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected
                  ? "border-primary bg-primary/10 shadow-lg shadow-primary/10"
                  : "border-border bg-background/30"
              )}
            >
              <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-md bg-muted">
                {video.thumbnail ? (
                  <Image
                    src={video.thumbnail}
                    alt={video.title}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                    Sin imagen
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-medium text-primary">#{index + 1}</p>
                <p className="line-clamp-2 text-sm font-semibold leading-snug">{video.title}</p>
                <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <User className="h-3 w-3" />
                    {video.channel}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {video.duration > 0 ? formatDuration(video.duration) : "—"}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
