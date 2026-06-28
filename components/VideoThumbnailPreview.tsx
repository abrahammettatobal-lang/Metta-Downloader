import Image from "next/image";
import { ExternalLink, Play } from "lucide-react";

interface VideoThumbnailPreviewProps {
  videoId: string;
  title: string;
  thumbnail?: string;
}

export function VideoThumbnailPreview({
  videoId,
  title,
  thumbnail,
}: VideoThumbnailPreviewProps) {
  const src = thumbnail ?? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  const youtubeUrl = `https://www.youtube.com/watch?v=${videoId}`;

  return (
    <div className="relative aspect-video overflow-hidden rounded-xl bg-[var(--meet-surface)]">
      <Image src={src} alt={title} fill className="object-cover" unoptimized />
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm">
          <Play className="h-7 w-7 fill-white ml-0.5" />
        </span>
      </div>
      <a
        href={youtubeUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-black/60 px-3 py-1.5 text-xs text-white backdrop-blur-sm hover:bg-black/75 transition-colors"
      >
        <ExternalLink className="h-3.5 w-3.5" />
        Ver en YouTube
      </a>
    </div>
  );
}
