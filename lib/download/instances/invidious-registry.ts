import type { InstanceCandidate } from "./instance-health";

const INVIDIOUS_INSTANCES_API = "https://api.invidious.io/instances.json?sort_by=health";

const STATIC_INVIDIOUS: InstanceCandidate[] = [
  { name: "inv.nadeko.net", apiUrl: "https://inv.nadeko.net" },
  { name: "invidious.nerdvpn.de", apiUrl: "https://invidious.nerdvpn.de" },
  { name: "invidious.tiekoetter.com", apiUrl: "https://invidious.tiekoetter.com" },
  { name: "invidious.f5.si", apiUrl: "https://invidious.f5.si" },
  { name: "yt.chocolatemoo53.com", apiUrl: "https://yt.chocolatemoo53.com" },
  { name: "inv.zoomerville.com", apiUrl: "https://inv.zoomerville.com" },
];

interface InvidiousEntryMeta {
  uri?: string;
  type?: string;
  api?: boolean;
  stats?: { health?: { score?: number } };
  monitor?: { uptime?: number; down?: boolean };
}

type InvidiousApiRow = [string, InvidiousEntryMeta];

let cachedInstances: InstanceCandidate[] | null = null;
let cachedAt = 0;
const CACHE_MS = 15 * 60 * 1000;

function parseInvidiousApiRows(rows: InvidiousApiRow[]): InstanceCandidate[] {
  return rows
    .map((entry) => {
      const meta = Array.isArray(entry) ? entry[1] : null;
      if (!meta?.uri?.startsWith("http")) return null;
      if (meta.type && !meta.type.startsWith("http")) return null;
      if (meta.monitor?.down === true) return null;

      const score = meta.stats?.health?.score ?? meta.monitor?.uptime ?? 0;
      return {
        name: new URL(meta.uri).hostname,
        apiUrl: meta.uri.replace(/\/$/, ""),
        score,
      };
    })
    .filter((row): row is InstanceCandidate & { score: number } => row !== null)
    .sort((a, b) => b.score - a.score)
    .map(({ name, apiUrl }) => ({ name, apiUrl }));
}

export async function getInvidiousInstances(): Promise<InstanceCandidate[]> {
  if (cachedInstances && Date.now() - cachedAt < CACHE_MS) {
    return cachedInstances;
  }

  try {
    const res = await fetch(INVIDIOUS_INSTANCES_API, {
      headers: { Accept: "application/json" },
    });

    if (res.ok) {
      const data = (await res.json()) as InvidiousApiRow[];
      const fromApi = parseInvidiousApiRows(data);

      if (fromApi.length > 0) {
        cachedInstances = dedupe([...fromApi, ...STATIC_INVIDIOUS]);
        cachedAt = Date.now();
        return cachedInstances;
      }
    }
  } catch {
    // fallback
  }

  cachedInstances = dedupe(STATIC_INVIDIOUS);
  cachedAt = Date.now();
  return cachedInstances;
}

function dedupe(list: InstanceCandidate[]): InstanceCandidate[] {
  const seen = new Set<string>();
  return list.filter((i) => {
    if (seen.has(i.apiUrl)) return false;
    seen.add(i.apiUrl);
    return true;
  });
}
