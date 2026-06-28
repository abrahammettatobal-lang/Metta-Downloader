import { NextResponse } from "next/server";
import { getProvidersHealth } from "@/lib/download/health";

export async function GET() {
  try {
    const health = await getProvidersHealth();
    return NextResponse.json(health);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al obtener estado.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
