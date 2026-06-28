import os from "os";
import path from "path";

/** Writable downloads dir: /tmp on Vercel, project folder elsewhere. */
export function getDownloadsDir(): string {
  if (process.env.METTA_DOWNLOADS_DIR?.trim()) {
    return process.env.METTA_DOWNLOADS_DIR.trim();
  }
  if (process.env.VERCEL) {
    return path.join(os.tmpdir(), "metta-downloads");
  }
  return path.join(process.cwd(), "tmp-downloads");
}

export const DOWNLOADS_DIR = getDownloadsDir();
