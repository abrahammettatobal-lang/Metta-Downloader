import type { InstanceCandidate } from "./instance-health";

const INVIDIOUS_INSTANCES_API = "https://api.invidious.io/instances.json?sort_by=health";

const STATIC_INVIDIOUS: InstanceCandidate[] = [
  { name: "invidious.io", apiUrl: "https://invidious.io" },
  { name: "yewtu.be", apiUrl: "https://yewtu.be" },
  { name: "inv.nadeko.net", apiUrl: "https://inv.nadeko.net" },
  { name: "invidious.nerdvpn.de", apiUrl: "https://invidious.nerdvpn.de" },
  { name: "invidious.protokolla.fi", apiUrl: "https://invidious.protokolla.fi" },
  { name: "invidious.privacyredirect.com", apiUrl: "https://invidious.privacyredirect.com" },
  { name: "invidious.materialio.us", apiUrl: "https://invidious.materialio.us" },
  { name: "invidious.private.coffee", apiUrl: "https://invidious.private.coffee" },
  { name: "inv.tux.pizza", apiUrl: "https://inv.tux.pizza" },
  { name: "invidious.fdn.fr", apiUrl: "https://invidious.fdn.fr" },
];

interface InvidiousInstanceJson {
  uri?: string;
  type?: string;
  api?: boolean;
  stats?: { health?: { score?: number } };
}

let cachedInstances: InstanceCandidate[] | null = null;
let cachedAt = 0;
const CACHE_MS = 30 * 60 * 1000;

export async function getInvidiousInstances(): Promise<InstanceCandidate[]> {
  if (cachedInstances && Date.now() - cachedAt < CACHE_MS) {
    return cachedInstances;
  }

  try {
    const res = await fetch(INVIDIOUS_INSTANCES_API, {
      headers: { Accept: "application/json" },
    });

    if (res.ok) {
      const data = (await res.json()) as InvidiousInstanceJson[];
      const fromApi = data
        .filter((i) => i.uri && (i.type === "api" || i.api === true))
        .sort((a, b) => (b.stats?.health?.score ?? 0) - (a.stats?.health?.score ?? 0))
        .map((i) => ({
          name: new URL(i.uri!).hostname,
          apiUrl: i.uri!.replace(/\/$/, ""),
        }));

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
