import { NextResponse } from "next/server";
import { startCleanupScheduler } from "@/lib/cleanup";
import {
  canStartJob,
  checkRateLimit,
  createJob,
  getClientIp,
} from "@/lib/jobs";
import {
  checkDependencies,
  getVideoMetadata,
  startDownloadJob,
  YtDlpError,
} from "@/lib/ytdlp";
import { ValidationError } from "@/lib/validators";
import type { DownloadRequest } from "@/lib/types";

startCleanupScheduler();

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rateCheck = checkRateLimit(ip);
    if (!rateCheck.allowed) {
      return NextResponse.json({ error: rateCheck.reason }, { status: 429 });
    }

    const jobCheck = canStartJob(ip);
    if (!jobCheck.allowed) {
      return NextResponse.json({ error: jobCheck.reason }, { status: 429 });
    }

    const body = (await request.json()) as DownloadRequest;
    if (!body?.metadata?.url || !body?.format) {
      return NextResponse.json(
        { error: "Datos incompletos para iniciar la descarga." },
        { status: 400 }
      );
    }

    if (body.format !== "mp3" && body.format !== "mp4") {
      return NextResponse.json({ error: "Formato no válido." }, { status: 400 });
    }

    await checkDependencies(body.format);

    const metadata = await getVideoMetadata(body.metadata.url);
    if (metadata.id !== body.metadata.id) {
      return NextResponse.json(
        { error: "La metadata no coincide con el video solicitado." },
        { status: 400 }
      );
    }

    const job = createJob({
      ip,
      format: body.format,
      metadata,
      input: body.metadata.url,
    });

    startDownloadJob({
      jobId: job.id,
      format: body.format,
      metadata,
    }).catch(() => {});

    return NextResponse.json({ jobId: job.id });
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 400 });
    }
    if (err instanceof YtDlpError) {
      const status = err.code === "YTDLP_NOT_FOUND" || err.code === "FFMPEG_NOT_FOUND" ? 503 : 400;
      return NextResponse.json({ error: err.message, code: err.code }, { status });
    }
    return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 });
  }
}
