import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ConvertDownloadPanel } from "@/components/ConvertDownloadPanel";
import { YouTubePlayer } from "@/components/YouTubePlayer";
import { Button } from "@/components/ui/button";
import type { DownloadFormat } from "@/lib/types";

const VIDEO_ID_RE = /^[\w-]{11}$/;

export default async function ConvertPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    format?: string;
    title?: string;
    thumb?: string;
    channel?: string;
    duration?: string;
  }>;
}) {
  const { id } = await params;
  const query = await searchParams;

  if (!VIDEO_ID_RE.test(id)) {
    return (
      <AppShell title="Error" subtitle="ID de video no válido.">
        <Button asChild className="btn-meet">
          <Link href="/">Volver al inicio</Link>
        </Button>
      </AppShell>
    );
  }

  const format: DownloadFormat = query.format === "mp4" ? "mp4" : "mp3";
  const title = query.title?.trim() || "Video de YouTube";
  const duration = query.duration ? Number.parseInt(query.duration, 10) : undefined;
  const channel = query.channel?.trim();

  return (
    <AppShell subtitle={`Conversión a ${format.toUpperCase()}`} title={title}>
      <div className="flex flex-col gap-5">
        <Button variant="ghost" size="sm" className="w-fit btn-meet-ghost -mt-2" asChild>
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
            Volver
          </Link>
        </Button>

        {(channel || duration) && (
          <div
            className="flex flex-wrap gap-3 rounded-xl px-4 py-3 text-xs"
            style={{
              background: "rgba(61,52,37,0.04)",
              border: "1px solid var(--meet-border)",
              color: "var(--meet-muted)",
            }}
          >
            {channel && <span>Canal: {channel}</span>}
            {duration != null && duration > 0 && (
              <span>
                Duración: {Math.floor(duration / 60)}:
                {String(duration % 60).padStart(2, "0")}
              </span>
            )}
            <span>Formato: {format.toUpperCase()}</span>
          </div>
        )}

        <div className="meet-card overflow-hidden p-5 space-y-3">
          <p className="font-mono-label" style={{ color: "var(--meet-muted)" }}>
            Vista previa
          </p>
          <YouTubePlayer videoId={id} title={title} />
        </div>

        <div className="meet-card p-5">
          <p className="font-mono-label mb-1" style={{ color: "var(--meet-muted)" }}>
            Descargar
          </p>
          <p className="text-sm mb-4" style={{ color: "var(--meet-muted)" }}>
            Sin ventanas emergentes. El archivo se prepara en el servidor y lo guardas con un
            clic.
          </p>
          <ConvertDownloadPanel
            videoId={id}
            format={format}
            title={title}
            thumbnail={query.thumb?.trim()}
            channel={channel}
            duration={Number.isFinite(duration) ? duration : undefined}
          />
        </div>
      </div>
    </AppShell>
  );
}
