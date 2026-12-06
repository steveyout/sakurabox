import { NextRequest, NextResponse } from "next/server";
import type { EpisodeMeta } from "@/types/anime";

export const dynamic = "force-dynamic";

interface AniZipRawEpisode {
  title?: Record<string, string>;
  overview?: string;
  summary?: string;
  image?: string;
  airDate?: string;
  airdate?: string;
  airDateUtc?: string;
  runtime?: number;
  length?: number;
  rating?: string;
}

interface AniZipPayload {
  episodes?: Record<string, AniZipRawEpisode>;
}

const episodeCache = new Map<
  string,
  { episodes: Record<number, EpisodeMeta>; expiresAt: number }
>();
const CACHE_TTL_MS = 60 * 60 * 1000;

export async function GET(req: NextRequest) {
  const anilistId = (req.nextUrl.searchParams.get("anilistId") || "").trim();
  if (!anilistId || !/^\d+$/.test(anilistId)) {
    return NextResponse.json(
      { success: false, error: "Valid numeric anilistId required", episodes: {} },
      { status: 400 }
    );
  }

  const cached = episodeCache.get(anilistId);
  if (cached && Date.now() < cached.expiresAt) {
    return NextResponse.json(
      { success: true, episodes: cached.episodes },
      { headers: { "Cache-Control": "public, max-age=3600" } }
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);

  try {
    const res = await fetch(
      `https://api.ani.zip/mappings?anilist_id=${anilistId}`,
      {
        headers: { Accept: "application/json" },
        signal: controller.signal,
        cache: "no-store",
      }
    );

    if (!res.ok) {
      return NextResponse.json({ success: true, episodes: {} });
    }

    const data = (await res.json()) as AniZipPayload;
    const rawEpisodes = data?.episodes || {};
    const episodes: Record<number, EpisodeMeta> = {};

    for (const [key, ep] of Object.entries(rawEpisodes)) {
      if (!/^\d+$/.test(key) || !ep) continue;
      const num = Number(key);
      if (!Number.isFinite(num) || num <= 0) continue;

      const titleObj = ep.title || {};
      const title =
        titleObj.en || titleObj["x-jat"] || titleObj.ja || Object.values(titleObj)[0] || null;
      const rawOverview = ep.overview || ep.summary || null;
      const overview = rawOverview
        ? rawOverview.replace(/\nSource:\s*.*$/i, "").trim()
        : null;

      episodes[num] = {
        number: num,
        title,
        overview,
        image: ep.image || null,
        airDate: ep.airDate || ep.airdate || ep.airDateUtc || null,
        runtime:
          typeof ep.runtime === "number"
            ? ep.runtime
            : typeof ep.length === "number"
            ? ep.length
            : null,
        rating: ep.rating || null,
      };
    }

    if (Object.keys(episodes).length > 0) {
      if (episodeCache.size > 200) {
        const oldestKey = episodeCache.keys().next().value;
        if (oldestKey) episodeCache.delete(oldestKey);
      }
      episodeCache.set(anilistId, {
        episodes,
        expiresAt: Date.now() + CACHE_TTL_MS,
      });
    }

    return NextResponse.json(
      { success: true, episodes },
      { headers: { "Cache-Control": "public, max-age=3600" } }
    );
  } catch {
    return NextResponse.json({ success: true, episodes: {} });
  } finally {
    clearTimeout(timeout);
  }
}
