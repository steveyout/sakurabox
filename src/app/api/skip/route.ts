import { NextRequest, NextResponse } from "next/server";
import type { SkipSegment, SkipSegmentType } from "@/types/anime";

export const dynamic = "force-dynamic";

interface AniZipEpisode {
  seasonNumber?: number;
  episodeNumber?: number;
}

interface AniZipResponse {
  mappings?: {
    imdb_id?: string | null;
    mal_id?: number | null;
  };
  episodes?: Record<string, AniZipEpisode>;
}

interface IntroDbSegmentRaw {
  start_sec?: number;
  end_sec?: number;
}

interface IntroDbResponse {
  intro?: IntroDbSegmentRaw | null;
  recap?: IntroDbSegmentRaw | null;
  outro?: IntroDbSegmentRaw | null;
  post_credits?: IntroDbSegmentRaw | null;
}

interface AniSkipResponse {
  found?: boolean;
  results?: Array<{
    skipType?: string;
    interval?: {
      startTime?: number;
      endTime?: number;
    };
  }>;
}

const LABELS: Record<SkipSegmentType, string> = {
  intro: "Skip Intro",
  recap: "Skip Recap",
  outro: "Skip Outro",
  post_credits: "Skip Credits",
};

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 6000, revalidate = 1800): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
      next: { revalidate },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const anilistId = (searchParams.get("anilistId") || "").trim();
  const ep = Math.max(1, parseInt(searchParams.get("ep") || "1", 10) || 1);
  const queryMalId = searchParams.get("malId") ? Number(searchParams.get("malId")) || null : null;

  if (!anilistId || !/^\d+$/.test(anilistId)) {
    return NextResponse.json(
      { success: false, error: "Valid numeric anilistId required", segments: [] },
      { status: 400 }
    );
  }

  const aniZip = await fetchJsonWithTimeout<AniZipResponse>(
    `https://api.ani.zip/mappings?anilist_id=${anilistId}`,
    6000,
    3600
  );

  const imdbId = aniZip?.mappings?.imdb_id || null;
  const effectiveMalId = queryMalId || aniZip?.mappings?.mal_id || null;
  const epMapping = aniZip?.episodes?.[String(ep)];
  const season = epMapping?.seasonNumber && epMapping.seasonNumber > 0 ? epMapping.seasonNumber : 1;
  const episodeNum = epMapping?.episodeNumber && epMapping.episodeNumber > 0 ? epMapping.episodeNumber : ep;

  const segments: SkipSegment[] = [];
  let source: "introdb" | "aniskip" | null = null;

  // 1. Primary: IntroDB API (uses IMDb ID + season + episode)
  if (imdbId) {
    const introDbUrl = `https://api.introdb.app/segments?imdb_id=${encodeURIComponent(imdbId)}&season=${season}&episode=${episodeNum}`;
    const introDbData = await fetchJsonWithTimeout<IntroDbResponse>(introDbUrl, 5000, 1800);

    if (introDbData) {
      const keys: SkipSegmentType[] = ["intro", "recap", "outro", "post_credits"];
      for (const key of keys) {
        const raw = introDbData[key];
        if (
          raw &&
          typeof raw.start_sec === "number" &&
          typeof raw.end_sec === "number" &&
          raw.end_sec > raw.start_sec
        ) {
          segments.push({
            type: key,
            label: LABELS[key],
            start: raw.start_sec,
            end: raw.end_sec,
            source: "introdb",
          });
        }
      }
      if (segments.length > 0) {
        source = "introdb";
      }
    }
  }

  // 2. Fallback: AniSkip API (uses MAL ID + AniList episode number)
  if (segments.length === 0 && effectiveMalId) {
    const aniSkipUrl = `https://api.aniskip.com/v2/skip-times/${effectiveMalId}/${ep}?types=op&types=ed&types=recap&episodeLength=0`;
    const aniSkipData = await fetchJsonWithTimeout<AniSkipResponse>(aniSkipUrl, 5000, 1800);

    if (aniSkipData?.found && Array.isArray(aniSkipData.results)) {
      for (const r of aniSkipData.results) {
        const start = r.interval?.startTime;
        const end = r.interval?.endTime;
        if (typeof start !== "number" || typeof end !== "number" || end <= start) continue;

        let type: SkipSegmentType | null = null;
        if (r.skipType === "op" || r.skipType === "mixed-op") type = "intro";
        else if (r.skipType === "ed" || r.skipType === "mixed-ed") type = "outro";
        else if (r.skipType === "recap") type = "recap";

        if (type) {
          segments.push({
            type,
            label: LABELS[type],
            start,
            end,
            source: "aniskip",
          });
        }
      }
      if (segments.length > 0) {
        source = "aniskip";
      }
    }
  }

  segments.sort((a, b) => a.start - b.start);

  return NextResponse.json({
    success: true,
    source,
    imdbId,
    malId: effectiveMalId,
    season,
    episode: episodeNum,
    segments,
  });
}
