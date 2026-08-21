const HEALTH_VIDEO_ID = "jNQXAC9IVRw";
const CACHE_TTL_MS = 30 * 60 * 1000;

export interface InstanceCandidate {
  apiUrl: string;
  name: string;
}

const healthCache = new Map<string, { ok: boolean; checkedAt: number }>();

export async function checkInstanceHealth(
  apiUrl: string,
  timeoutMs = 8000
): Promise<boolean> {
  const cached = healthCache.get(apiUrl);
  if (cached && Date.now() - cached.checkedAt < CACHE_TTL_MS) {
    return cached.ok;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${apiUrl.replace(/\/$/, "")}/streams/${HEALTH_VIDEO_ID}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });

    if (!res.ok) {
      healthCache.set(apiUrl, { ok: false, checkedAt: Date.now() });
      return false;
    }

    const data = (await res.json()) as { videoStreams?: unknown[]; audioStreams?: unknown[] };
    const ok =
      Array.isArray(data.videoStreams) ||
      Array.isArray(data.audioStreams) ||
      typeof data === "object";

    healthCache.set(apiUrl, { ok, checkedAt: Date.now() });
    return ok;
  } catch {
    healthCache.set(apiUrl, { ok: false, checkedAt: Date.now() });
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkInvidiousHealth(
  apiUrl: string,
  timeoutMs = 8000
): Promise<boolean> {
  const cached = healthCache.get(apiUrl);
  if (cached && Date.now() - cached.checkedAt < CACHE_TTL_MS) {
    return cached.ok;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(
      `${apiUrl.replace(/\/$/, "")}/api/v1/videos/${HEALTH_VIDEO_ID}?local=true`,
      { signal: controller.signal, headers: { Accept: "application/json" } }
    );

    if (!res.ok) {
      healthCache.set(apiUrl, { ok: false, checkedAt: Date.now() });
      return false;
    }

    const data = (await res.json()) as {
      formatStreams?: unknown[];
      adaptiveFormats?: unknown[];
    };
    const ok =
      (Array.isArray(data.formatStreams) && data.formatStreams.length > 0) ||
      (Array.isArray(data.adaptiveFormats) && data.adaptiveFormats.length > 0);
    healthCache.set(apiUrl, { ok, checkedAt: Date.now() });
    return ok;
  } catch {
    healthCache.set(apiUrl, { ok: false, checkedAt: Date.now() });
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function filterHealthyInstances(
  instances: InstanceCandidate[],
  checker: (url: string) => Promise<boolean>,
  max = 5
): Promise<InstanceCandidate[]> {
  const healthy: InstanceCandidate[] = [];

  for (const instance of instances) {
    if (healthy.length >= max) break;
    const ok = await checker(instance.apiUrl);
    if (ok) healthy.push(instance);
  }

  // Never fall back to known-unhealthy instances — that only wastes time and floods logs.
  return healthy;
}

export function clearHealthCache(): void {
  healthCache.clear();
}

export { HEALTH_VIDEO_ID };
