import { NextResponse } from "next/server";
import { youplexFetch } from "@/lib/youplex";

export const dynamic = "force-dynamic";

let cachedProviders: { data: unknown; expiresAt: number } | null = null;
const CACHE_MS = 5 * 60 * 1000;

export async function GET() {
  try {
    if (cachedProviders && Date.now() < cachedProviders.expiresAt) {
      return NextResponse.json(cachedProviders.data);
    }

    const res = await youplexFetch("/providers/anime", "providers", "list", {
      timeoutMs: 12000,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return NextResponse.json(
        {
          success: false,
          error: `Upstream providers error (${res.status})`,
          details: text.slice(0, 200),
          providers: [],
        },
        { status: res.status }
      );
    }

    const data = await res.json();
    cachedProviders = { data, expiresAt: Date.now() + CACHE_MS };
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch anime providers";
    return NextResponse.json(
      { success: false, error: message, providers: [] },
      { status: 502 }
    );
  }
}
