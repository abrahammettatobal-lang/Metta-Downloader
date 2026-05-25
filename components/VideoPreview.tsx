"use client";

import Image from "next/image";
import { formatDuration } from "@/lib/utils";
import type { DownloadFormat, VideoMetadata } from "@/lib/types";
import { Clock, User, FileAudio, FileVideo } from "lucide-react";

interface VideoPreviewProps {
  metadata: VideoMetadata;
  format: DownloadFormat;
}

export function VideoPreview({ metadata, format }: VideoPreviewProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-5">
      <div className="relative aspect-video w-full sm:w-48 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-muted">
        {metadata.thumbnail ? (
          <Image
            src={metadata.thumbnail}
            alt={metadata.title}
            fill
            className="object-cover"
            unoptimized
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground text-sm">
            Sin miniatura
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 min-w-0">
        <h2 className="text-lg font-semibold leading-tight line-clamp-2">{metadata.title}</h2>

        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <User className="h-4 w-4 shrink-0" />
            {metadata.channel}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4 shrink-0" />
            {formatDuration(metadata.duration)}
          </span>
          <span className="flex items-center gap-1.5">
            {format === "mp3" ? (
              <FileAudio className="h-4 w-4 shrink-0" />
            ) : (
              <FileVideo className="h-4 w-4 shrink-0" />
            )}
            {format.toUpperCase()}
          </span>
        </div>
      </div>
    </div>
  );
}
