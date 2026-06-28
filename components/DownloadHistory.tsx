"use client";

import Image from "next/image";
import Link from "next/link";
import { Clock, Download, Trash2, History, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useHistory } from "@/hooks/use-history";
import { formatDuration, getRelativeTime, cleanVideoTitle } from "@/lib/utils";

export function DownloadHistory() {
  const { history, isLoaded, removeFromHistory, clearHistory } = useHistory();

  if (!isLoaded || history.length === 0) return null;

  return (
    <div className="meet-card p-5 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-[#8b7355]" />
          <p className="font-mono-label" style={{ color: "var(--meet-muted)" }}>
            Historial reciente
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-[10px] text-muted-foreground hover:text-destructive"
          onClick={clearHistory}
        >
          <XCircle className="mr-1 h-3 w-3" />
          Limpiar
        </Button>
      </div>

      <div className="space-y-3">
        {history.map((item) => (
          <div
            key={item.id}
            className="group relative flex items-center gap-3 rounded-xl border border-[var(--meet-border)] bg-[rgba(61,52,37,0.02)] p-2.5 transition-all hover:bg-[rgba(61,52,37,0.05)]"
          >
            <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-lg bg-[var(--meet-surface)]">
              <Image
                src={item.thumbnail}
                alt={item.title}
                fill
                className="object-cover"
                unoptimized
              />
              <div className="absolute bottom-0.5 right-0.5 rounded bg-black/70 px-1 text-[9px] text-white">
                {item.format.toUpperCase()}
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <Link
                href={`/convert/${item.videoId}?format=${item.format}&title=${encodeURIComponent(
                  item.title
                )}&channel=${encodeURIComponent(item.channel)}&duration=${item.duration}`}
                className="block group-hover:text-[#8b7355] transition-colors"
              >
                <p className="truncate text-xs font-semibold leading-snug">
                  {cleanVideoTitle(item.title)}
                </p>
              </Link>
              <div className="mt-1 flex items-center gap-3 text-[10px] text-muted-foreground">
                <span className="truncate max-w-[100px]">{item.channel}</span>
                <span className="flex items-center gap-1 shrink-0">
                  <Clock className="h-2.5 w-2.5" />
                  {getRelativeTime(item.timestamp)}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={() => removeFromHistory(item.id)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-[#8b7355] hover:bg-[#8b7355]/10"
                asChild
              >
                <Link
                  href={`/convert/${item.videoId}?format=${item.format}&title=${encodeURIComponent(
                    item.title
                  )}&channel=${encodeURIComponent(item.channel)}&duration=${item.duration}`}
                >
                  <Download className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
