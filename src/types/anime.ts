export type MediaFormat =
  | "TV"
  | "TV_SHORT"
  | "MOVIE"
  | "SPECIAL"
  | "OVA"
  | "ONA"
  | "MUSIC";

export type MediaStatus =
  | "FINISHED"
  | "RELEASING"
  | "NOT_YET_RELEASED"
  | "CANCELLED"
  | "HIATUS";

export type MediaSeason = "WINTER" | "SPRING" | "SUMMER" | "FALL";

export type MediaListStatus =
  | "CURRENT"
  | "PLANNING"
  | "COMPLETED"
  | "DROPPED"
  | "PAUSED"
  | "REPEATING";

export interface AnimeTitle {
  romaji: string | null;
  english: string | null;
  native: string | null;
  userPreferred?: string | null;
}

export interface AnimeCoverImage {
  extraLarge: string | null;
  large: string | null;
  medium: string | null;
  color: string | null;
}

export interface AnimeTrailer {
  id: string | null;
  site: string | null;
  thumbnail: string | null;
}

export interface NextAiringEpisode {
  airingAt: number;
  timeUntilAiring: number;
  episode: number;
}

export interface StreamingEpisode {
  title: string | null;
  thumbnail: string | null;
  url: string | null;
  site: string | null;
}

export interface AnimeStudioEdge {
  isMain: boolean;
  node: {
    id: number;
    name: string;
  };
}

export interface AnimeCharacterEdge {
  id: number;
  role: string;
  node: {
    id: number;
    name: {
      full: string;
    };
    image: {
      large: string | null;
      medium: string | null;
    };
  };
  voiceActors: Array<{
    id: number;
    name: {
      full: string;
    };
    languageV2: string;
    image: {
      medium: string | null;
    };
  }>;
}

export interface AnimeRelationEdge {
  relationType: string;
  node: AnimeSummary;
}

export interface AnimeSummary {
  id: number;
  idMal: number | null;
  title: AnimeTitle;
  coverImage: AnimeCoverImage;
  bannerImage: string | null;
  format: MediaFormat | null;
  status: MediaStatus | null;
  episodes: number | null;
  duration: number | null;
  season: MediaSeason | null;
  seasonYear: number | null;
  averageScore: number | null;
  popularity: number | null;
  genres: string[];
  description: string | null;
  nextAiringEpisode: NextAiringEpisode | null;
  trailer: AnimeTrailer | null;
  isAdult?: boolean;
}

export interface AnimeDetail extends AnimeSummary {
  synonyms: string[];
  meanScore: number | null;
  favourites: number | null;
  source: string | null;
  countryOfOrigin: string | null;
  startDate: { year: number | null; month: number | null; day: number | null } | null;
  endDate: { year: number | null; month: number | null; day: number | null } | null;
  tags: Array<{ id: number; name: string; rank: number; isMediaSpoiler: boolean }>;
  studios: {
    edges: AnimeStudioEdge[];
  };
  characters: {
    edges: AnimeCharacterEdge[];
  };
  relations: {
    edges: AnimeRelationEdge[];
  };
  recommendations: {
    nodes: Array<{
      mediaRecommendation: AnimeSummary | null;
    }>;
  };
  streamingEpisodes: StreamingEpisode[];
}

export interface AiringScheduleItem {
  id: number;
  airingAt: number;
  timeUntilAiring: number;
  episode: number;
  media: AnimeSummary;
}

/* YouPlex / movies-scrapper API Types */
export interface AnimeProviderMeta {
  id: string;
  name: string;
  displayName: string;
  providerName: string;
  label: string;
  emoji: string;
  rank: number;
  priority: number;
  type: string;
  client: boolean;
}

export interface StreamSource {
  id: string;
  name: string;
  optionLabel?: string;
  server?: string;
  provider?: string;
  providerName?: string;
  providerLabel?: string;
  quality: string;
  qualityKey?: string;
  qualityRank?: number;
  type: string;
  isM3U8: boolean;
  url: string;
  rawUrl?: string;
  proxyUrl?: string;
  directClient?: boolean;
  alreadyProxied?: boolean;
}

export interface StreamSubtitle {
  id: string;
  url: string;
  lang: string;
  language: string;
  label: string;
  display: string;
  type: string;
}

export interface StreamScrapeResponse {
  success: boolean;
  error?: string;
  stream?: string;
  url?: string;
  provider?: string;
  providerName?: string;
  providerLabel?: string;
  label?: string;
  server?: string;
  quality?: string;
  sources: StreamSource[];
  subtitles: StreamSubtitle[];
  captions?: StreamSubtitle[];
  available_providers?: AnimeProviderMeta[];
  anilistId?: number | string;
  malId?: number | null;
  episode?: number;
  audio?: "sub" | "dub";
  cached?: boolean;
  duration?: string;
}

/* Local Persistence & User Library Types */
export interface ContinueWatchingItem {
  anilistId: number;
  title: string;
  coverImage: string;
  bannerImage: string | null;
  episode: number;
  totalEpisodes: number | null;
  timestamp: number;
  duration: number;
  audio: "sub" | "dub";
  updatedAt: number;
}

export type LocalWatchStatus = "WATCHING" | "PLANNING" | "COMPLETED" | "PAUSED" | "DROPPED";

export interface BookmarkItem {
  anilistId: number;
  title: string;
  coverImage: string;
  format: MediaFormat | null;
  episodes: number | null;
  averageScore: number | null;
  status: LocalWatchStatus;
  addedAt: number;
}

export type SkipSegmentType = "intro" | "recap" | "outro" | "post_credits";

export interface SkipSegment {
  type: SkipSegmentType;
  label: string;
  start: number;
  end: number;
  source: "introdb" | "aniskip";
  expectedDuration?: number;
}

export interface PlayerPreferences {
  audio: "sub" | "dub";
  provider: string; // "" for Auto
  autoPlay: boolean;
  autoNext: boolean;
  autoSkipIntro: boolean;
  autoSkipOutro: boolean;
  ambientMode: boolean;
  subtitleSize: "sm" | "md" | "lg";
  subtitleColor: "white" | "yellow" | "cyan" | "pink";
  subtitleBgOpacity: "none" | "low" | "medium" | "high";
  subtitlePosition: "bottom" | "raised";
  anilistAutoSync: boolean;
}

export interface EpisodeProgressRecord {
  timestamp: number;
  duration: number;
  updatedAt: number;
}

export interface AniListViewer {
  id: number;
  name: string;
  avatar: {
    large: string | null;
    medium: string | null;
  };
  siteUrl: string;
}

export interface AniListMediaListEntry {
  id: number;
  mediaId: number;
  status: MediaListStatus;
  score: number;
  progress: number;
  updatedAt: number;
  media: AnimeSummary;
}

export interface EpisodeMeta {
  number: number;
  title: string | null;
  overview: string | null;
  image: string | null;
  airDate: string | null;
  runtime: number | null;
  rating: string | null;
  isFiller?: boolean;
  isRecap?: boolean;
}
