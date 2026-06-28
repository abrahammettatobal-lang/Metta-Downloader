import { getProviderOrder } from "@/lib/download/config";
import {
  checkInstanceHealth,
  checkInvidiousHealth,
} from "@/lib/download/instances/instance-health";
import { getInvidiousInstances } from "@/lib/download/instances/invidious-registry";
import { getPipedInstances } from "@/lib/download/instances/piped-registry";
import { listProvidersForHealth } from "@/lib/download/orchestrator";

export async function getProvidersHealth() {
  const order = getProviderOrder();
  const providers = listProvidersForHealth();

  const pipedAll = await getPipedInstances();
  const invidiousAll = await getInvidiousInstances();

  const pipedChecks = await Promise.all(
    pipedAll.slice(0, 6).map(async (i) => ({
      name: i.name,
      apiUrl: i.apiUrl,
      healthy: await checkInstanceHealth(i.apiUrl, 6000),
    }))
  );

  const invidiousChecks = await Promise.all(
    invidiousAll.slice(0, 6).map(async (i) => ({
      name: i.name,
      apiUrl: i.apiUrl,
      healthy: await checkInvidiousHealth(i.apiUrl, 6000),
    }))
  );

  return {
    environment: process.env.RAILWAY_ENVIRONMENT
      ? "railway"
      : process.env.VERCEL
        ? "vercel"
        : "local",
    providerOrder: order,
    providers: providers.map((p) => ({
      id: p.id,
      enabled: p.isEnabled(),
    })),
    piped: {
      total: pipedAll.length,
      checked: pipedChecks,
      healthyCount: pipedChecks.filter((c) => c.healthy).length,
    },
    invidious: {
      total: invidiousAll.length,
      checked: invidiousChecks,
      healthyCount: invidiousChecks.filter((c) => c.healthy).length,
    },
  };
}
