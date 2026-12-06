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

interface JikanEpisodeItem {
  mal_id?: number;
  title?: string;
  aired?: string | null;
  filler?: boolean;
  recap?: boolean;
}

interface JikanEpisodesPayload {
  pagination?: { has_next_page?: boolean };
  data?: JikanEpisodeItem[];
}

const episodeCache = new Map<
  string,
  { episodes: Record<number, EpisodeMeta>; expiresAt: number }
>();
const CACHE_TTL_MS = 60 * 60 * 1000;

async function fetchJikanPage(
  malId: string,
  page: number
): Promise<JikanEpisodesPayload | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(
      `https://api.jikan.moe/v4/anime/${malId}/episodes?page=${page}`,
      {
        headers: { Accept: "application/json" },
        signal: controller.signal,
        cache: "no-store",
      }
    );
    if (!res.ok) return null;
    return (await res.json()) as JikanEpisodesPayload;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchJikanFlags(
  malId: string
): Promise<Map<number, { isFiller: boolean; isRecap: boolean; title?: string; aired?: string | null }>> {
  const flags = new Map<
    number,
    { isFiller: boolean; isRecap: boolean; title?: string; aired?: string | null }
  >();
  if (!malId || !/^\d+$/.test(malId)) return flags;

  try {
    let page = 1;
    while (page <= 3) {
      const payload = await fetchJikanPage(malId, page);
      if (!payload?.data?.length) break;
      for (const item of payload.data) {
        const num = Number(item.mal_id);
        if (!Number.isFinite(num) || num <= 0) continue;
        flags.set(num, {
          isFiller: Boolean(item.filler),
          isRecap: Boolean(item.recap),
          title: item.title || undefined,
          aired: item.aired || null,
        });
      }
      if (!payload.pagination?.has_next_page) break;
      page += 1;
    }
  } catch {
    // Non-blocking enrichment; return whatever was collected
  }
  return flags;
}

export async function GET(req: NextRequest) {
  const anilistId = (req.nextUrl.searchParams.get("anilistId") || "").trim();
  const rawMalId = (req.nextUrl.searchParams.get("malId") || "").trim();
  const malId = /^\d+$/.test(rawMalId) ? rawMalId : "";

  if (!anilistId || !/^\d+$/.test(anilistId)) {
    return NextResponse.json(
      { success: false, error: "Valid numeric anilistId required", episodes: {} },
      { status: 400 }
    );
  }

  const cacheKey = `${anilistId}:${malId}`;
  const cached = episodeCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return NextResponse.json(
      { success: true, episodes: cached.episodes },
      { headers: { "Cache-Control": "public, max-age=3600" } }
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);

  try {
    const [anizipResult, jikanFlags] = await Promise.all([
      fetch(`https://api.ani.zip/mappings?anilist_id=${anilistId}`, {
        headers: { Accept: "application/json" },
        signal: controller.signal,
        cache: "no-store",
      })
        .then(async (res) => (res.ok ? ((await res.json()) as AniZipPayload) : null))
        .catch(() => null),
      fetchJikanFlags(malId),
    ]);

    const rawEpisodes = anizipResult?.episodes || {};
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
      const jikan = jikanFlags.get(num);

      episodes[num] = {
        number: num,
        title: title || jikan?.title || null,
        overview,
        image: ep.image || null,
        airDate: ep.airDate || ep.airdate || ep.airDateUtc || jikan?.aired || null,
        runtime:
          typeof ep.runtime === "number"
            ? ep.runtime
            : typeof ep.length === "number"
            ? ep.length
            : null,
        rating: ep.rating || null,
        isFiller: jikan?.isFiller || false,
        isRecap: jikan?.isRecap || false,
      };
    }

    for (const [num, jikan] of jikanFlags.entries()) {
      if (!episodes[num]) {
        episodes[num] = {
          number: num,
          title: jikan.title || null,
          overview: null,
          image: null,
          airDate: jikan.aired || null,
          runtime: null,
          rating: null,
          isFiller: jikan.isFiller,
          isRecap: jikan.isRecap,
        };
      }
    }

    if (Object.keys(episodes).length > 0) {
      if (episodeCache.size > 200) {
        const oldestKey = episodeCache.keys().next().value;
        if (oldestKey) episodeCache.delete(oldestKey);
      }
      episodeCache.set(cacheKey, {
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
