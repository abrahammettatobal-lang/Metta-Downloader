import { Innertube, type Innertube as InnertubeType } from "youtubei.js";

let client: InnertubeType | null = null;
let clientInit: Promise<InnertubeType> | null = null;

type InnerTubeClientName =
  | "IOS"
  | "WEB"
  | "MWEB"
  | "WEB_EMBEDDED"
  | "TV_EMBEDDED";

const METADATA_CLIENTS: InnerTubeClientName[] = [
  "IOS",
  "WEB",
  "MWEB",
  "WEB_EMBEDDED",
  "TV_EMBEDDED",
];

function isLoginOrBotError(err: unknown): boolean {
  const message = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  if (message.includes("login required") || message.includes("sign in")) return true;
  const info = (err as { info?: { error_type?: string } })?.info;
  return info?.error_type === "LOGIN_REQUIRED";
}

function isBlockedStatus(status: string | undefined): boolean {
  return status === "LOGIN_REQUIRED" || status === "UNPLAYABLE";
}

export async function getInnertube(): Promise<InnertubeType> {
  if (client) return client;
  if (!clientInit) {
    clientInit = Innertube.create({
      lang: "es",
      location: "ES",
      retrieve_player: true,
    }).then((yt) => {
      client = yt;
      return yt;
    });
  }
  return clientInit;
}

export function extractVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[\w-]{11}$/.test(trimmed)) return trimmed;

  try {
    const url = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    const v = url.searchParams.get("v");
    if (v && /^[\w-]{11}$/.test(v)) return v;

    const pathMatch = url.pathname.match(
      /^\/(?:shorts|embed|live|v)\/([\w-]{11})/
    );
    if (pathMatch) return pathMatch[1];

    const shortMatch = url.pathname.match(/^\/([\w-]{11})$/);
    if (shortMatch) return shortMatch[1];
  } catch {
    // not a url
  }

  return null;
}

/** Convierte cualquier URL de YouTube (incl. Shorts) a formato watch estándar. */
export function normalizeYouTubeUrl(input: string): string | null {
  const id = extractVideoId(input);
  if (!id) return null;
  return `https://www.youtube.com/watch?v=${id}`;
}

export async function getVideoBasicInfo(videoId: string) {
  const yt = await getInnertube();
  let lastError: unknown;

  for (const innerClient of METADATA_CLIENTS) {
    try {
      const info = await yt.getBasicInfo(videoId, { client: innerClient });
      const status = info.playability_status?.status;

      if (isBlockedStatus(status)) {
        lastError = new Error(`Video is login required (${innerClient})`);
        continue;
      }

      return info;
    } catch (err) {
      lastError = err;
      if (isLoginOrBotError(err)) continue;
      throw err;
    }
  }

  throw lastError ?? new Error("Video is login required");
}
