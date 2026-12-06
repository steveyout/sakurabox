import { NextRequest, NextResponse } from "next/server";
import { anilistQuery } from "@/lib/anilist";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const query = typeof body?.query === "string" ? body.query.trim() : "";
    const variables =
      body?.variables && typeof body.variables === "object"
        ? (body.variables as Record<string, unknown>)
        : undefined;
    const rawRevalidate = Number(body?.revalidateSeconds);
    const revalidateSeconds = Number.isFinite(rawRevalidate)
      ? Math.max(120, Math.min(3600, Math.floor(rawRevalidate)))
      : 300;

    if (!query || query.length > 16000) {
      return NextResponse.json({ error: "Invalid GraphQL query" }, { status: 400 });
    }

    // Strictly read-only proxy
    if (/\bmutation\b/i.test(query)) {
      return NextResponse.json({ error: "Mutations are not permitted" }, { status: 403 });
    }

    const data = await anilistQuery<unknown>(query, variables, revalidateSeconds);
    return NextResponse.json(
      { data },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
        },
      }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "AniList proxy error";
    const status = message.includes("429") || /rate limit/i.test(message) ? 429 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
