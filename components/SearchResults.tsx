"use client";

import Image from "next/image";
import Link from "next/link";
import { Clock, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, formatDuration, cleanVideoTitle } from "@/lib/utils";
import type { VideoMetadata } from "@/lib/types";

interface SearchResultsProps {
  results: VideoMetadata[];
  selectedId: string | null;
  onSelect: (video: VideoMetadata) => void;
}

function convertHref(video: VideoMetadata, format: "mp3" | "mp4") {
  const params = new URLSearchParams({
    format,
    title: video.title,
    thumb: video.thumbnail ?? "",
    channel: video.channel,
    duration: String(video.duration ?? 0),
  });
  return `/convert/${video.id}?${params.toString()}`;
}

export function SearchResults({ results, selectedId, onSelect }: SearchResultsProps) {
  return (
    <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
      {results.map((video, index) => {
        const selected = selectedId === video.id;
        return (
          <div
            key={video.id}
            className={cn(
              "flex w-full gap-3 rounded-2xl border p-3 transition-all",
              selected
                ? "border-[#8b7355]/45 bg-[rgba(139,115,85,0.1)]"
                : "border-[var(--meet-border)] bg-[rgba(61,52,37,0.03)]"
            )}
          >
            <button
              type="button"
              onClick={() => onSelect(video)}
              className="flex min-w-0 flex-1 gap-3 text-left rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b7355]/30"
            >
              <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-lg bg-[var(--meet-surface)]">
                {video.thumbnail ? (
                  <Image
                    src={video.thumbnail}
                    alt={video.title}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                ) : (
                  <div
                    className="flex h-full items-center justify-center text-xs"
                    style={{ color: "var(--meet-muted)" }}
                  >
                    Sin imagen
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-mono-label text-[#8b7355]">#{index + 1}</p>
                <p className="line-clamp-2 text-sm font-semibold leading-snug">
                  {cleanVideoTitle(video.title)}
                </p>
                <div
                  className="flex flex-wrap gap-3 text-xs"
                  style={{ color: "var(--meet-muted)" }}
                >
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
            <div className="flex shrink-0 flex-col justify-center gap-2">
              <Button size="sm" variant="ghost" className="btn-meet-ghost h-8 px-3 text-xs" asChild>
                <Link href={convertHref(video, "mp3")}>MP3</Link>
              </Button>
              <Button size="sm" variant="ghost" className="btn-meet-ghost h-8 px-3 text-xs" asChild>
                <Link href={convertHref(video, "mp4")}>MP4</Link>
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
