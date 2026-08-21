import type { InstanceCandidate } from "./instance-health";

const PIPED_INSTANCES_API = "https://piped-instances.kavin.rocks/";

const STATIC_PIPED: InstanceCandidate[] = [
  { name: "private.coffee", apiUrl: "https://api.piped.private.coffee" },
  { name: "tokhmi.xyz", apiUrl: "https://pipedapi.tokhmi.xyz" },
  { name: "lunar.icu", apiUrl: "https://piped-api.lunar.icu" },
  { name: "mha.fi", apiUrl: "https://api-piped.mha.fi" },
  { name: "syncpundit.io", apiUrl: "https://pipedapi.syncpundit.io" },
  { name: "leptons.xyz", apiUrl: "https://pipedapi.leptons.xyz" },
  { name: "r4fo.com", apiUrl: "https://pipedapi.r4fo.com" },
  { name: "nosebs.ru", apiUrl: "https://pipedapi.nosebs.ru" },
  { name: "darkness.services", apiUrl: "https://pipedapi.darkness.services" },
  { name: "orangenet.cc", apiUrl: "https://pipedapi.orangenet.cc" },
  { name: "adminforge.de", apiUrl: "https://pipedapi.adminforge.de" },
  { name: "colinslegacy.com", apiUrl: "https://pipedapi.colinslegacy.com" },
  { name: "cfe.re", apiUrl: "https://piped-api.cfe.re" },
  { name: "looleh.xyz", apiUrl: "https://api.looleh.xyz" },
  { name: "vyper.me", apiUrl: "https://yapi.vyper.me" },
];

interface PipedInstanceJson {
  name?: string;
  api_url?: string;
  uptime_24h?: number;
  up_to_date?: boolean;
}

let cachedInstances: InstanceCandidate[] | null = null;
let cachedAt = 0;
const CACHE_MS = 30 * 60 * 1000;

export async function getPipedInstances(): Promise<InstanceCandidate[]> {
  if (cachedInstances && Date.now() - cachedAt < CACHE_MS) {
    return cachedInstances;
  }

  try {
    const res = await fetch(PIPED_INSTANCES_API, {
      headers: { Accept: "application/json" },
    });

    if (res.ok) {
      const data = (await res.json()) as PipedInstanceJson[];
      const fromApi = data
        .filter((i) => i.api_url && (i.uptime_24h ?? 0) > 50)
        .sort((a, b) => (b.uptime_24h ?? 0) - (a.uptime_24h ?? 0))
        .map((i) => ({
          name: (i.name ?? i.api_url ?? "piped").trim(),
          apiUrl: i.api_url!.replace(/\/$/, ""),
        }));

      if (fromApi.length > 0) {
        cachedInstances = dedupe([...fromApi, ...STATIC_PIPED]);
        cachedAt = Date.now();
        return cachedInstances;
      }
    }
  } catch {
    // fallback
  }

  cachedInstances = dedupe(STATIC_PIPED);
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
