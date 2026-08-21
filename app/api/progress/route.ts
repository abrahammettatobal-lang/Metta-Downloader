import { NextResponse } from "next/server";
import { getJobProgressAsync } from "@/lib/ytdlp";
import { DOWNLOADS_DIR } from "@/lib/downloads-dir";
import path from "path";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Se requiere el ID del job." }, { status: 400 });
  }

  const progress = await getJobProgressAsync(id);
  if (!progress) {
    return NextResponse.json({ error: "Job no encontrado o expirado." }, { status: 404 });
  }

  const savePath = progress.savePath
    ? path.relative(process.cwd(), progress.savePath)
    : path.relative(process.cwd(), DOWNLOADS_DIR);

  return NextResponse.json({
    id: progress.id,
    status: progress.status,
    progress: progress.progress,
    logs: progress.logs.slice(-40),
    error: progress.error,
    fileName: progress.fileName,
    fileSize: progress.fileSize,
    savePath: progress.status === "ready" ? savePath.replace(/\\/g, "/") : null,
    providerUsed: progress.providerUsed,
  });
}
