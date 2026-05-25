import fs from "fs";
import { createReadStream } from "fs";
import { Readable } from "stream";
import { NextResponse } from "next/server";
import { getDownloadedFile } from "@/lib/ytdlp";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "ID de archivo no válido." }, { status: 400 });
  }

  const file = await getDownloadedFile(id);
  if (!file) {
    return NextResponse.json(
      { error: "Archivo no encontrado o expirado." },
      { status: 404 }
    );
  }

  const stat = fs.statSync(file.path);
  const stream = createReadStream(file.path);
  const webStream = Readable.toWeb(stream) as ReadableStream;

  return new NextResponse(webStream, {
    headers: {
      "Content-Type": file.fileName.endsWith(".mp3")
        ? "audio/mpeg"
        : "video/mp4",
      "Content-Disposition": `attachment; filename="${encodeURIComponent(file.fileName)}"`,
      "Content-Length": stat.size.toString(),
    },
  });
}
