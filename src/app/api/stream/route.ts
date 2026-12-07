import { NextRequest, NextResponse } from "next/server";
import { youplexFetch } from "@/lib/youplex";

export const dynamic = "force-dynamic";

function sanitizeTitleParam(raw: string): string {
  return raw
    .replace(/['’"`<>\\;|{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const anilistId = (searchParams.get("anilistId") || searchParams.get("id") || "").trim();
  const ep = Math.max(1, parseInt(searchParams.get("ep") || searchParams.get("episode") || "1", 10) || 1);
  const audio = searchParams.get("audio")?.toLowerCase() === "dub" ? "dub" : "sub";
  const provider = (searchParams.get("provider") || "").trim();
  const malId = (searchParams.get("malId") || "").trim();
  const title = sanitizeTitleParam(searchParams.get("title") || "");
  const altTitle = sanitizeTitleParam(searchParams.get("altTitle") || "");
  const refresh = searchParams.get("refresh") === "true";

  if (!anilistId || !/^\d+$/.test(anilistId)) {
    return NextResponse.json(
      { success: false, error: "Valid numeric 'anilistId' is required", sources: [], subtitles: [] },
      { status: 400 }
    );
  }

  const upstreamParams = new URLSearchParams({ audio });
  if (provider) upstreamParams.set("provider", provider);
  if (malId) upstreamParams.set("malId", malId);
  if (title) upstreamParams.set("title", title);
  if (altTitle) upstreamParams.set("altTitle", altTitle);
  if (refresh) upstreamParams.set("refresh", "true");

  try {
    const res = await youplexFetch(
      `/scrape/anime/${anilistId}/${ep}?${upstreamParams.toString()}`,
      "anime",
      anilistId,
      { timeoutMs: 24000 }
    );

    const data = await res.json().catch(() => null);
    if (!res.ok || !data) {
      // Return HTTP 200 so reverse-proxy error interceptors do not replace JSON with HTML
      return NextResponse.json({
        success: false,
        error: data?.error || `Stream lookup failed (${res.status})`,
        sources: data?.sources || [],
        subtitles: data?.subtitles || [],
        available_providers: data?.available_providers || [],
      });
    }

    return NextResponse.json(data);
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return NextResponse.json({
      success: false,
      error: isAbort
        ? "Stream lookup timed out. Try another provider or refresh."
        : err instanceof Error
        ? err.message
        : "Failed to connect to stream server",
      sources: [],
      subtitles: [],
    });
  }
}
