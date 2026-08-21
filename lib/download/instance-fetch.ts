const DEFAULT_HEADERS = {
  Accept: "application/json",
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
};

export async function fetchJson<T>(
  url: string,
  init?: RequestInit & { timeoutMs?: number }
): Promise<T> {
  const { timeoutMs = 15_000, ...fetchInit } = init ?? {};
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      ...fetchInit,
      signal: controller.signal,
      headers: { ...DEFAULT_HEADERS, ...fetchInit.headers },
    });

    const contentType = res.headers.get("content-type") ?? "";
    const body = await res.text();

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    if (!contentType.includes("json") && body.trimStart().startsWith("<")) {
      throw new Error("La instancia devolvió HTML en lugar de JSON (bloqueo o caída)");
    }

    try {
      return JSON.parse(body) as T;
    } catch {
      throw new Error(
        `Respuesta no válida: ${body.trimStart().slice(0, 60).replace(/\s+/g, " ")}`
      );
    }
  } finally {
    clearTimeout(timer);
  }
}
