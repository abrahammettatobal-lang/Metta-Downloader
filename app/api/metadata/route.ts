import { NextResponse } from "next/server";
import { startCleanupScheduler } from "@/lib/cleanup";
import { checkRateLimit, getClientIp } from "@/lib/jobs";
import { searchVideos, YtDlpError, checkSearchDependencies } from "@/lib/ytdlp";
import { ValidationError } from "@/lib/validators";
import type { MetadataRequest } from "@/lib/types";

startCleanupScheduler();

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rateCheck = checkRateLimit(ip);
    if (!rateCheck.allowed) {
      return NextResponse.json({ error: rateCheck.reason }, { status: 429 });
    }

    const body = (await request.json()) as MetadataRequest;
    if (!body?.input?.trim()) {
      return NextResponse.json({ error: "La entrada no puede estar vacía." }, { status: 400 });
    }

    await checkSearchDependencies();
    const results = await searchVideos(body.input);

    return NextResponse.json({ results });
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 400 });
    }
    if (err instanceof YtDlpError) {
      const status = err.code === "NOT_FOUND" ? 404 : err.code === "FFMPEG_NOT_FOUND" ? 503 : 400;
      return NextResponse.json({ error: err.message, code: err.code }, { status });
    }
    return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 });
  }
}
