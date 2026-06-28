import type { VideoMetadata } from "./types";
import { cleanVideoTitle } from "./utils";
import { extractVideoId } from "./youtube-client";

const YOUTUBE_HOSTS = [
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtu.be",
];

const PLAYLIST_PATTERNS = [
  /[?&]list=/i,
  /\/playlist/i,
];

const MAX_INPUT_LENGTH = 500;
const MAX_DURATION_SECONDS = 2 * 60 * 60; // 2 hours
export const SEARCH_RESULT_COUNT = 10;

export class ValidationError extends Error {
  constructor(
    message: string,
    public code: string
  ) {
    super(message);
    this.name = "ValidationError";
  }
}

export function sanitizeInput(raw: string): string {
  return raw.trim().slice(0, MAX_INPUT_LENGTH);
}

export function isYouTubeUrl(input: string): boolean {
  try {
    const url = new URL(input);
    return YOUTUBE_HOSTS.includes(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function isPlaylistUrl(input: string): boolean {
  if (!isYouTubeUrl(input)) return false;
  return PLAYLIST_PATTERNS.some((pattern) => pattern.test(input));
}

export function validateSearchQuery(query: string): void {
  if (!query || query.length < 2) {
    throw new ValidationError(
      "Escribe al menos 2 caracteres para buscar.",
      "QUERY_TOO_SHORT"
    );
  }
}

export function validateYouTubeUrl(url: string): void {
  if (!isYouTubeUrl(url)) {
    throw new ValidationError(
      "La URL debe ser de YouTube (youtube.com, youtu.be, Shorts o music.youtube.com).",
      "INVALID_URL"
    );
  }
  if (isPlaylistUrl(url)) {
    throw new ValidationError(
      "Las playlists no están permitidas. Usa la URL de un video individual.",
      "PLAYLIST_NOT_ALLOWED"
    );
  }
}

export function validateUserInput(raw: string): { input: string; isUrl: boolean } {
  const input = sanitizeInput(raw);
  if (!input) {
    throw new ValidationError("La entrada no puede estar vacía.", "EMPTY_INPUT");
  }

  const isUrl = isYouTubeUrl(input);
  if (isUrl) {
    validateYouTubeUrl(input);
    if (!extractVideoId(input)) {
      throw new ValidationError(
        "No se pudo extraer el ID del video de esa URL.",
        "INVALID_URL"
      );
    }
  } else {
    validateSearchQuery(input);
  }

  return { input, isUrl };
}

export function validateDuration(seconds: number): void {
  if (seconds <= 0) {
    throw new ValidationError(
      "No se pudo determinar la duración del video.",
      "INVALID_DURATION"
    );
  }
  if (seconds > MAX_DURATION_SECONDS) {
    throw new ValidationError(
      "El video supera el límite máximo de 2 horas.",
      "DURATION_TOO_LONG"
    );
  }
}

export function sanitizeFileName(name: string): string {
  const cleaned = cleanVideoTitle(name);
  return cleaned
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120) || "download";
}

export function buildYtDlpTarget(input: string, isUrl: boolean, searchCount = 1): string {
  if (isUrl) return input;
  const count = Math.max(1, Math.min(searchCount, SEARCH_RESULT_COUNT));
  return `ytsearch${count}:${input}`;
}

const VIDEO_ID_RE = /^[\w-]{11}$/;

export function validateClientMetadata(metadata: VideoMetadata): VideoMetadata {
  if (!metadata?.id || !VIDEO_ID_RE.test(metadata.id)) {
    throw new ValidationError("ID de video no válido.", "INVALID_ID");
  }

  const url =
    metadata.url && isYouTubeUrl(metadata.url)
      ? metadata.url
      : `https://www.youtube.com/watch?v=${metadata.id}`;

  validateYouTubeUrl(url);

  const urlId = extractVideoId(url);
  if (urlId && urlId !== metadata.id) {
    throw new ValidationError(
      "La URL no coincide con el video seleccionado.",
      "METADATA_MISMATCH"
    );
  }

  if (metadata.isLive) {
    throw new ValidationError(
      "Los directos en vivo no están soportados.",
      "LIVE_NOT_SUPPORTED"
    );
  }

  if (metadata.duration > 0) {
    validateDuration(metadata.duration);
  }

  return {
    ...metadata,
    url,
    title: metadata.title?.trim() || "Sin título",
    channel: metadata.channel?.trim() || "Canal desconocido",
    thumbnail:
      metadata.thumbnail ||
      `https://i.ytimg.com/vi/${metadata.id}/hqdefault.jpg`,
  };
}

export { MAX_DURATION_SECONDS };
