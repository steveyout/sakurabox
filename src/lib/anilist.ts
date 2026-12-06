import type {
  AiringScheduleItem,
  AnimeDetail,
  AnimeSummary,
  MediaFormat,
  MediaSeason,
  MediaStatus,
} from "@/types/anime";
import { getCurrentSeasonAndYear, getNextSeasonAndYear } from "@/lib/utils";

const ANILIST_API_URL = "https://graphql.anilist.co";
const STALE_TTL_MS = 24 * 60 * 60 * 1000; // Serve stale up to 24h if AniList rate-limits
const MAX_CACHE_ENTRIES = 500;

interface CacheEntry {
  data: unknown;
  freshUntil: number;
  staleUntil: number;
}

interface AniListRuntimeState {
  cache: Map<string, CacheEntry>;
  inflight: Map<string, Promise<unknown>>;
  cooldownUntil: number;
}

const globalForAniList = globalThis as unknown as {
  __sakuraboxAniList?: AniListRuntimeState;
};

function getRuntimeState(): AniListRuntimeState {
  if (!globalForAniList.__sakuraboxAniList) {
    globalForAniList.__sakuraboxAniList = {
      cache: new Map<string, CacheEntry>(),
      inflight: new Map<string, Promise<unknown>>(),
      cooldownUntil: 0,
    };
  }
  return globalForAniList.__sakuraboxAniList;
}

function setCacheEntry(key: string, data: unknown, revalidateSeconds: number) {
  const state = getRuntimeState();
  const now = Date.now();
  const freshMs = Math.max(60, revalidateSeconds) * 1000;
  // Refresh LRU insertion order
  if (state.cache.has(key)) {
    state.cache.delete(key);
  }
  state.cache.set(key, {
    data,
    freshUntil: now + freshMs,
    staleUntil: now + Math.max(freshMs, STALE_TTL_MS),
  });
  while (state.cache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = state.cache.keys().next().value;
    if (!oldestKey) break;
    state.cache.delete(oldestKey);
  }
}

async function fetchAniListUpstream<T>(
  query: string,
  variables?: Record<string, unknown>,
  maxAttempts = 3
): Promise<T> {
  const state = getRuntimeState();

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const now = Date.now();
    if (state.cooldownUntil > now) {
      const waitMs = Math.min(state.cooldownUntil - now, 4000);
      if (waitMs > 0) {
        await new Promise((r) => setTimeout(r, waitMs));
      }
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      const res = await fetch(ANILIST_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ query, variables }),
        signal: controller.signal,
        cache: "no-store",
      });

      const remaining = Number(res.headers.get("x-ratelimit-remaining"));
      if (Number.isFinite(remaining) && remaining <= 1) {
        state.cooldownUntil = Math.max(state.cooldownUntil, Date.now() + 2500);
      }

      if (res.status === 429) {
        const retryAfterSec = Number(res.headers.get("retry-after"));
        const cooldownMs =
          Number.isFinite(retryAfterSec) && retryAfterSec > 0
            ? Math.min(retryAfterSec * 1000, 60000)
            : 15000;
        state.cooldownUntil = Math.max(state.cooldownUntil, Date.now() + cooldownMs);

        if (attempt < maxAttempts - 1) {
          const backoffMs = Math.min(1500 * (attempt + 1), 3500);
          await new Promise((r) => setTimeout(r, backoffMs));
          continue;
        }
        throw new Error("AniList rate limited (429)");
      }

      const json = await res.json();
      if (!res.ok || json.errors) {
        const msg = json?.errors?.[0]?.message || `AniList request failed (${res.status})`;
        if (res.status >= 500 && attempt < maxAttempts - 1) {
          await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
          continue;
        }
        throw new Error(msg);
      }

      return json.data as T;
    } catch (err) {
      if (attempt < maxAttempts - 1) {
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
        continue;
      }
      throw err;
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new Error("AniList request failed");
}

const MEDIA_SUMMARY_FIELDS = `
  id
  idMal
  title {
    romaji
    english
    native
    userPreferred
  }
  coverImage {
    extraLarge
    large
    medium
    color
  }
  bannerImage
  format
  status
  episodes
  duration
  season
  seasonYear
  averageScore
  popularity
  genres
  description(asHtml: false)
  nextAiringEpisode {
    airingAt
    timeUntilAiring
    episode
  }
  trailer {
    id
    site
    thumbnail
  }
  isAdult
`;

export async function anilistQuery<T>(
  query: string,
  variables?: Record<string, unknown>,
  revalidateSeconds = 900
): Promise<T> {
  // Route browser queries through our cached server proxy to avoid VPN IP rate-limits
  if (typeof window !== "undefined") {
    const res = await fetch("/api/anilist", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ query, variables, revalidateSeconds }),
    });
    const json = await res.json();
    if (!res.ok || json.error) {
      throw new Error(json?.error || `AniList proxy failed (${res.status})`);
    }
    return json.data as T;
  }

  const state = getRuntimeState();
  const cacheKey = JSON.stringify({ q: query.replace(/\s+/g, " ").trim(), v: variables ?? null });
  const now = Date.now();
  const cached = state.cache.get(cacheKey);

  // 1. Fresh cache hit
  if (cached && cached.freshUntil > now) {
    return cached.data as T;
  }

  // 2. Stale cache hit: return immediately and refresh in background if not rate-limited
  if (cached && cached.staleUntil > now) {
    if (!state.inflight.has(cacheKey) && state.cooldownUntil <= now) {
      const refreshPromise = fetchAniListUpstream<T>(query, variables, 2)
        .then((freshData) => {
          setCacheEntry(cacheKey, freshData, revalidateSeconds);
          return freshData;
        })
        .catch(() => cached.data)
        .finally(() => {
          state.inflight.delete(cacheKey);
        });
      state.inflight.set(cacheKey, refreshPromise);
    }
    return cached.data as T;
  }

  // 3. Deduplicate concurrent in-flight requests
  const existing = state.inflight.get(cacheKey);
  if (existing) {
    return (await existing) as T;
  }

  const promise = fetchAniListUpstream<T>(query, variables, 3)
    .then((data) => {
      setCacheEntry(cacheKey, data, revalidateSeconds);
      return data;
    })
    .finally(() => {
      state.inflight.delete(cacheKey);
    });

  state.inflight.set(cacheKey, promise);
  return await promise;
}

export interface HomeDataPayload {
  trending: AnimeSummary[];
  season: AnimeSummary[];
  popular: AnimeSummary[];
  topRated: AnimeSummary[];
  upcoming: AnimeSummary[];
  currentSeason: { season: MediaSeason; year: number };
  nextSeason: { season: MediaSeason; year: number };
}

export async function getHomeData(): Promise<HomeDataPayload> {
  const current = getCurrentSeasonAndYear();
  const next = getNextSeasonAndYear();

  const query = `
    query HomeShowcase(
      $curSeason: MediaSeason,
      $curYear: Int,
      $nextSeason: MediaSeason,
      $nextYear: Int
    ) {
      trending: Page(page: 1, perPage: 18) {
        media(type: ANIME, sort: TRENDING_DESC, isAdult: false) {
          ${MEDIA_SUMMARY_FIELDS}
        }
      }
      season: Page(page: 1, perPage: 18) {
        media(type: ANIME, season: $curSeason, seasonYear: $curYear, sort: POPULARITY_DESC, isAdult: false) {
          ${MEDIA_SUMMARY_FIELDS}
        }
      }
      popular: Page(page: 1, perPage: 18) {
        media(type: ANIME, sort: POPULARITY_DESC, isAdult: false) {
          ${MEDIA_SUMMARY_FIELDS}
        }
      }
      topRated: Page(page: 1, perPage: 18) {
        media(type: ANIME, sort: SCORE_DESC, isAdult: false) {
          ${MEDIA_SUMMARY_FIELDS}
        }
      }
      upcoming: Page(page: 1, perPage: 18) {
        media(type: ANIME, season: $nextSeason, seasonYear: $nextYear, sort: POPULARITY_DESC, isAdult: false) {
          ${MEDIA_SUMMARY_FIELDS}
        }
      }
    }
  `;

  type RawHome = {
    trending: { media: AnimeSummary[] };
    season: { media: AnimeSummary[] };
    popular: { media: AnimeSummary[] };
    topRated: { media: AnimeSummary[] };
    upcoming: { media: AnimeSummary[] };
  };

  const data = await anilistQuery<RawHome>(
    query,
    {
      curSeason: current.season,
      curYear: current.year,
      nextSeason: next.season,
      nextYear: next.year,
    },
    1800
  );

  return {
    trending: data.trending.media,
    season: data.season.media,
    popular: data.popular.media,
    topRated: data.topRated.media,
    upcoming: data.upcoming.media,
    currentSeason: current,
    nextSeason: next,
  };
}

export interface SearchFilters {
  search?: string;
  genres?: string[];
  season?: MediaSeason;
  year?: number;
  format?: MediaFormat;
  status?: MediaStatus;
  sort?: string;
  page?: number;
  perPage?: number;
}

export interface SearchResult {
  media: AnimeSummary[];
  pageInfo: {
    total: number;
    currentPage: number;
    lastPage: number;
    hasNextPage: boolean;
  };
}

export async function searchAnime(filters: SearchFilters): Promise<SearchResult> {
  const query = `
    query SearchAnime(
      $page: Int,
      $perPage: Int,
      $search: String,
      $genres: [String],
      $season: MediaSeason,
      $seasonYear: Int,
      $format: MediaFormat,
      $status: MediaStatus,
      $sort: [MediaSort]
    ) {
      Page(page: $page, perPage: $perPage) {
        pageInfo {
          total
          currentPage
          lastPage
          hasNextPage
        }
        media(
          type: ANIME,
          isAdult: false,
          search: $search,
          genre_in: $genres,
          season: $season,
          seasonYear: $seasonYear,
          format: $format,
          status: $status,
          sort: $sort
        ) {
          ${MEDIA_SUMMARY_FIELDS}
        }
      }
    }
  `;

  const sortMap: Record<string, string[]> = {
    TRENDING_DESC: ["TRENDING_DESC"],
    POPULARITY_DESC: ["POPULARITY_DESC"],
    SCORE_DESC: ["SCORE_DESC"],
    START_DATE_DESC: ["START_DATE_DESC"],
    FAVOURITES_DESC: ["FAVOURITES_DESC"],
  };

  const variables: Record<string, unknown> = {
    page: filters.page || 1,
    perPage: filters.perPage || 24,
    sort: filters.search
      ? ["SEARCH_MATCH", "POPULARITY_DESC"]
      : sortMap[filters.sort || "TRENDING_DESC"] || ["TRENDING_DESC"],
  };

  if (filters.search?.trim()) variables.search = filters.search.trim();
  if (filters.genres && filters.genres.length > 0) variables.genres = filters.genres;
  if (filters.season) variables.season = filters.season;
  if (filters.year) variables.seasonYear = filters.year;
  if (filters.format) variables.format = filters.format;
  if (filters.status) variables.status = filters.status;

  type RawSearch = {
    Page: {
      pageInfo: SearchResult["pageInfo"];
      media: AnimeSummary[];
    };
  };

  const data = await anilistQuery<RawSearch>(query, variables, 300);
  return {
    media: data.Page.media,
    pageInfo: data.Page.pageInfo,
  };
}

export async function getAnimeDetails(id: number): Promise<AnimeDetail | null> {
  const query = `
    query AnimeDetail($id: Int) {
      Media(id: $id, type: ANIME) {
        ${MEDIA_SUMMARY_FIELDS}
        synonyms
        meanScore
        favourites
        source
        countryOfOrigin
        startDate { year month day }
        endDate { year month day }
        tags {
          id
          name
          rank
          isMediaSpoiler
        }
        studios(isMain: true) {
          edges {
            isMain
            node {
              id
              name
            }
          }
        }
        characters(sort: [ROLE, RELEVANCE, ID], page: 1, perPage: 12) {
          edges {
            id
            role
            node {
              id
              name { full }
              image { large medium }
            }
            voiceActors(language: JAPANESE, sort: RELEVANCE) {
              id
              name { full }
              languageV2
              image { medium }
            }
          }
        }
        relations {
          edges {
            relationType
            node {
              ${MEDIA_SUMMARY_FIELDS}
            }
          }
        }
        recommendations(sort: RATING_DESC, page: 1, perPage: 14) {
          nodes {
            mediaRecommendation {
              ${MEDIA_SUMMARY_FIELDS}
            }
          }
        }
        streamingEpisodes {
          title
          thumbnail
          url
          site
        }
      }
    }
  `;

  type RawDetail = { Media: AnimeDetail | null };
  const data = await anilistQuery<RawDetail>(query, { id }, 3600);
  return data.Media;
}

export async function getAiringSchedule(
  startEpoch: number,
  endEpoch: number
): Promise<AiringScheduleItem[]> {
  const query = `
    query WeeklySchedule($page: Int, $start: Int, $end: Int) {
      Page(page: $page, perPage: 50) {
        pageInfo {
          hasNextPage
        }
        airingSchedules(airingAt_greater: $start, airingAt_lesser: $end, sort: TIME) {
          id
          airingAt
          timeUntilAiring
          episode
          media {
            ${MEDIA_SUMMARY_FIELDS}
          }
        }
      }
    }
  `;

  type RawSchedulePage = {
    Page: {
      pageInfo: { hasNextPage: boolean };
      airingSchedules: AiringScheduleItem[];
    };
  };

  const allItems: AiringScheduleItem[] = [];
  for (let page = 1; page <= 3; page += 1) {
    const data = await anilistQuery<RawSchedulePage>(
      query,
      { page, start: startEpoch, end: endEpoch },
      600
    );
    const items = (data.Page.airingSchedules || []).filter(
      (item) => item.media && !item.media.isAdult
    );
    allItems.push(...items);
    if (!data.Page.pageInfo?.hasNextPage) break;
  }

  return allItems;
}

export async function getUpcomingWeekSchedule(): Promise<AiringScheduleItem[]> {
  // Round to 30-minute buckets so AniList schedule responses cache cleanly across visitors
  const bucketSec = Math.floor(Date.now() / 1800000) * 1800;
  return getAiringSchedule(bucketSec - 6 * 3600, bucketSec + 7 * 86400);
}

export const ANILIST_GENRES = [
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Ecchi",
  "Fantasy",
  "Horror",
  "Mahou Shoujo",
  "Mecha",
  "Music",
  "Mystery",
  "Psychological",
  "Romance",
  "Sci-Fi",
  "Slice of Life",
  "Sports",
  "Supernatural",
  "Thriller",
];
