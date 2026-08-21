import fs from "fs";
import path from "path";

/** Optional Netscape cookies file to bypass YouTube bot checks on servers. */
export function getYoutubeCookiesPath(): string | null {
  const fromEnv = process.env.YTDLP_COOKIES_PATH?.trim();
  if (fromEnv && fs.existsSync(fromEnv)) {
    return path.resolve(fromEnv);
  }

  const defaultPath = path.join(process.cwd(), "data", "cookies.txt");
  if (fs.existsSync(defaultPath)) {
    return path.resolve(defaultPath);
  }

  return null;
}

export function hasYoutubeCookies(): boolean {
  return getYoutubeCookiesPath() !== null;
}
