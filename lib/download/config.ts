import type { ProviderId } from "./types";

const DEFAULT_LOCAL: ProviderId[] = ["ytdlp", "innertube", "piped", "invidious"];
const DEFAULT_DATACENTER: ProviderId[] = ["ytdlp", "innertube", "piped", "invidious"];

function isDatacenterHost(): boolean {
  return Boolean(process.env.RAILWAY_ENVIRONMENT || process.env.VERCEL);
}

const ALL_PROVIDERS: ProviderId[] = ["innertube", "piped", "invidious", "ytdlp", "cobalt"];

function parseProviderList(raw: string | undefined): ProviderId[] {
  if (!raw?.trim()) return [];
  return raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((id): id is ProviderId => ALL_PROVIDERS.includes(id as ProviderId));
}

function getDisabledProviders(): Set<ProviderId> {
  const raw = process.env.DOWNLOAD_DISABLE_PROVIDERS ?? "";
  return new Set(parseProviderList(raw));
}

export function getProviderOrder(): ProviderId[] {
  const explicit = parseProviderList(process.env.DOWNLOAD_PROVIDER_ORDER);
  const base =
    explicit.length > 0
      ? explicit
      : isDatacenterHost()
        ? DEFAULT_DATACENTER
        : DEFAULT_LOCAL;

  const disabled = getDisabledProviders();
  return base.filter((id) => !disabled.has(id));
}

export function isProviderEnabled(id: ProviderId): boolean {
  return !getDisabledProviders().has(id) && getProviderOrder().includes(id);
}
