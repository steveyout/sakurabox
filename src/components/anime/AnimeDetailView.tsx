"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Check,
  Clock,
  Eye,
  EyeOff,
  Film,
  Filter,
  Image as ImageIcon,
  LayoutGrid,
  Play,
  Plus,
  RefreshCw,
  Search,
  Star,
  Tv,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLibrary } from "@/context/LibraryContext";
import { TrailerModal } from "@/components/anime/TrailerModal";
import { AnimeCarousel } from "@/components/anime/AnimeCarousel";
import { EpisodeCard } from "@/components/anime/EpisodeCard";
import { ShareButton } from "@/components/ui/ShareButton";
import {
  formatCountdown,
  formatFormat,
  formatStatus,
  getBestCover,
  getDisplayTitle,
  stripHtml,
} from "@/lib/utils";
import type {
  AnimeDetail,
  EpisodeMeta,
  LocalWatchStatus,
  MediaListStatus,
} from "@/types/anime";

interface AnimeDetailViewProps {
  anime: AnimeDetail;
}

const CHUNK_SIZE = 50;

export function AnimeDetailView({ anime }: AnimeDetailViewProps) {
  const { authenticated, getEntryForMedia, syncMediaEntry } = useAuth();
  const {
    continueWatching,
    isBookmarked,
    getBookmark,
    setBookmarkStatus,
    removeBookmark,
    isEpisodeWatched,
    getEpisodeProgress,
  } = useLibrary();

  const [trailerOpen, setTrailerOpen] = useState(false);
  const [epQuery, setEpQuery] = useState("");
  const [chunkIndex, setChunkIndex] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [episodeMap, setEpisodeMap] = useState<Record<number, EpisodeMeta>>({});
  const [epViewMode, setEpViewMode] = useState<"detailed" | "compact">("detailed");
  const [hideSpoilers, setHideSpoilers] = useState(false);
  const [hideFillers, setHideFillers] = useState(false);
  const [expandedSynopsis, setExpandedSynopsis] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const epParams = new URLSearchParams({ anilistId: String(anime.id) });
    if (anime.idMal) epParams.set("malId", String(anime.idMal));
    fetch(`/api/episodes?${epParams.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.episodes) {
          setEpisodeMap(data.episodes);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [anime.id, anime.idMal]);

  const title = getDisplayTitle(anime.title);
  const cover = getBestCover(anime);
  const synopsis = stripHtml(anime.description);
  const studios = anime.studios?.edges?.map((e) => e.node.name) || [];

  const totalEpisodes = useMemo(() => {
    if (anime.episodes && anime.episodes > 0) return anime.episodes;
    if (anime.nextAiringEpisode?.episode && anime.nextAiringEpisode.episode > 1) {
      return anime.nextAiringEpisode.episode - 1;
    }
    if (anime.streamingEpisodes?.length) return anime.streamingEpisodes.length;
    return 12;
  }, [anime]);

  const resumeItem = continueWatching.find((c) => c.anilistId === anime.id);
  const startEp = resumeItem?.episode || 1;

  const bookmarked = isBookmarked(anime.id);
  const bookmark = getBookmark(anime.id);
  const anilistEntry = getEntryForMedia(anime.id);

  // Episode chunks for long series
  const chunks = useMemo(() => {
    const out: Array<{ start: number; end: number; label: string }> = [];
    for (let s = 1; s <= totalEpisodes; s += CHUNK_SIZE) {
      const e = Math.min(totalEpisodes, s + CHUNK_SIZE - 1);
      out.push({ start: s, end: e, label: `${s}–${e}` });
    }
    return out;
  }, [totalEpisodes]);

  const activeChunk = chunks[chunkIndex] || chunks[0];

  const visibleEpisodes = useMemo(() => {
    const q = epQuery.trim();
    if (q) {
      const list: number[] = [];
      for (let i = 1; i <= totalEpisodes; i += 1) {
        const epMeta = episodeMap[i];
        const streamMeta = anime.streamingEpisodes?.[i - 1];
        if (
          String(i).includes(q) ||
          streamMeta?.title?.toLowerCase().includes(q.toLowerCase()) ||
          epMeta?.title?.toLowerCase().includes(q.toLowerCase())
        ) {
          list.push(i);
        }
      }
      return list.slice(0, 100);
    }
    if (!activeChunk) return [];
    const list: number[] = [];
    for (let i = activeChunk.start; i <= activeChunk.end; i += 1) {
      list.push(i);
    }
    return list;
  }, [epQuery, totalEpisodes, activeChunk, anime.streamingEpisodes, episodeMap]);

  const recommendations = useMemo(
    () =>
      (anime.recommendations?.nodes || [])
        .map((n) => n.mediaRecommendation)
        .filter((m): m is NonNullable<typeof m> => Boolean(m)),
    [anime.recommendations]
  );

  const handleLocalStatusChange = (status: LocalWatchStatus) => {
    setBookmarkStatus(anime, status);
  };

  const handleAniListStatusChange = async (status: MediaListStatus) => {
    setSyncing(true);
    await syncMediaEntry({
      mediaId: anime.id,
      status,
      progress: anilistEntry?.progress ?? 0,
    });
    setSyncing(false);
  };

  return (
    <div className="space-y-12">
      {/* BoredFlix-style Full-Bleed Detail Hero */}
      <section className="relative isolate pt-28 sm:pt-36 pb-12 overflow-hidden bg-[var(--hero-bg)]">
        <div className="absolute inset-0 -z-10 pointer-events-none">
          <div className="h-full w-full md:w-[82%] md:ml-auto bf-hero-mask">
            <img
              src={anime.bannerImage || cover}
              alt=""
              className={`h-full w-full object-cover object-[center_22%] ${
                anime.bannerImage ? "opacity-85" : "opacity-45 blur-md scale-105"
              }`}
            />
          </div>
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to right, var(--hero-bg) 0%, var(--hero-fade-mid) 45%, transparent 100%)",
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to top, var(--hero-bg) 0%, var(--hero-fade-mid) 42%, var(--hero-fade-top) 100%)",
            }}
          />
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 lg:gap-12">
            {/* Left Main Info */}
            <div className="flex-1 min-w-0 max-w-2xl space-y-4">
              <div>
                <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.06]">
                  {title}
                </h1>
                {anime.title.romaji && anime.title.romaji !== title && (
                  <p className="mt-1 text-sm text-slate-400">
                    {anime.title.romaji}
                  </p>
                )}
              </div>

              {anime.genres.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm font-medium text-slate-200">
                  {anime.genres.map((g, idx) => (
                    <React.Fragment key={g}>
                      {idx > 0 && <span className="text-slate-400">·</span>}
                      <Link
                        href={`/browse?genre=${encodeURIComponent(g)}`}
                        prefetch={false}
                        className="hover:text-[var(--text-primary)] hover:underline transition-colors"
                      >
                        {g}
                      </Link>
                    </React.Fragment>
                  ))}
                </div>
              )}

              {/* Action Pills Row */}
              <div className="pt-1 flex flex-wrap items-center gap-2.5">
                <Link
                  href={`/watch/${anime.id}/${startEp}`}
                  prefetch={false}
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-full bf-pill-active text-sm font-semibold hover:opacity-90 transition-all"
                >
                  <Play className="h-4 w-4 fill-current" />
                  {resumeItem ? `Continue Ep ${startEp}` : "Play"}
                </Link>

                <button
                  type="button"
                  onClick={() =>
                    bookmarked
                      ? removeBookmark(anime.id)
                      : handleLocalStatusChange("PLANNING")
                  }
                  aria-label={bookmarked ? "Remove from My List" : "Add to My List"}
                  title={bookmarked ? "Saved in My List" : "Add to My List"}
                  className={`h-11 w-11 inline-flex items-center justify-center rounded-full border transition-colors cursor-pointer ${
                    bookmarked
                      ? "bf-pill-active border-transparent"
                      : "glass-pill text-slate-100 hover:bg-[var(--surface-hover)]"
                  }`}
                >
                  {bookmarked ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Plus className="h-4.5 w-4.5" />
                  )}
                </button>

                {anime.trailer?.id && (
                  <button
                    type="button"
                    onClick={() => setTrailerOpen(true)}
                    aria-label="Watch trailer"
                    title="Watch trailer"
                    className="inline-flex items-center gap-2 h-11 px-4 rounded-full glass-pill text-xs sm:text-sm font-medium text-slate-100 hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                  >
                    <Film className="h-4 w-4" />
                    <span>Trailer</span>
                  </button>
                )}

                <ShareButton
                  title={`${title} — SakuraBox`}
                  text={`Watch ${title} in HD Sub & Dub on SakuraBox`}
                  path={`/anime/${anime.id}`}
                />

                <select
                  aria-label="Local watchlist status"
                  value={bookmark?.status || ""}
                  onChange={(e) => {
                    const val = e.target.value as LocalWatchStatus;
                    if (val) handleLocalStatusChange(val);
                  }}
                  className="py-2.5 px-3.5 leading-snug rounded-full glass-pill text-xs font-medium text-slate-100 focus:outline-none cursor-pointer"
                >
                  <option value="" className="bg-[var(--select-bg)]">
                    + Watchlist Status
                  </option>
                  <option value="WATCHING" className="bg-[var(--select-bg)]">
                    Watching
                  </option>
                  <option value="PLANNING" className="bg-[var(--select-bg)]">
                    Plan to Watch
                  </option>
                  <option value="COMPLETED" className="bg-[var(--select-bg)]">
                    Completed
                  </option>
                  <option value="PAUSED" className="bg-[var(--select-bg)]">
                    Paused
                  </option>
                  <option value="DROPPED" className="bg-[var(--select-bg)]">
                    Dropped
                  </option>
                </select>
              </div>

              {/* Inline Stats Line */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-semibold text-slate-100">
                {anime.seasonYear && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-slate-300" />
                    {anime.seasonYear}
                  </span>
                )}
                <span className="px-2 py-0.5 rounded bg-white/10 border border-white/15 text-[11px] font-bold">
                  {formatFormat(anime.format)}
                </span>
                {anime.averageScore && (
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 fill-[#facc15] text-[#facc15]" />
                    {(anime.averageScore / 10).toFixed(1)}
                  </span>
                )}
                {anime.duration && (
                  <span className="inline-flex items-center gap-1 text-slate-300 font-medium">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    {anime.duration}m
                  </span>
                )}
              </div>

              {studios.length > 0 && (
                <p className="text-xs text-slate-400">
                  Studio <span className="text-white font-medium">{studios.join(", ")}</span>
                </p>
              )}

              {anime.nextAiringEpisode && (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-xs font-medium text-emerald-500">
                  <Tv className="h-3.5 w-3.5" />
                  Episode {anime.nextAiringEpisode.episode} airs in{" "}
                  {formatCountdown(anime.nextAiringEpisode.timeUntilAiring)}
                </div>
              )}

              <div className="space-y-1">
                <p
                  className={`text-sm text-slate-200 leading-relaxed whitespace-pre-line ${
                    expandedSynopsis ? "" : "line-clamp-3"
                  }`}
                >
                  {synopsis || "No synopsis available."}
                </p>
                {synopsis && synopsis.length > 180 && (
                  <button
                    type="button"
                    onClick={() => setExpandedSynopsis((s) => !s)}
                    className="text-xs font-semibold text-white hover:underline cursor-pointer"
                  >
                    {expandedSynopsis ? "Show less" : "Read more"}
                  </button>
                )}
              </div>
            </div>

            {/* Right BoredFlix Frosted Key-Value Metadata Panel */}
            <div className="w-full lg:w-[320px] shrink-0 rounded-2xl glass-panel divide-y divide-[var(--glass-border)] text-xs">
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-400">Status</span>
                <span className="font-semibold text-white">{formatStatus(anime.status)}</span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-400">Format</span>
                <span className="font-semibold text-white">{formatFormat(anime.format)}</span>
              </div>
              {anime.season && anime.seasonYear && (
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-slate-400">Premiered</span>
                  <span className="font-semibold text-white">
                    {anime.season.charAt(0) + anime.season.slice(1).toLowerCase()} {anime.seasonYear}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-400">Episodes</span>
                <span className="font-semibold text-white">{totalEpisodes || "TBA"}</span>
              </div>
              {anime.duration && (
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-slate-400">Runtime</span>
                  <span className="font-semibold text-white">{anime.duration} min</span>
                </div>
              )}
              {authenticated && (
                <div className="flex items-center justify-between gap-2 px-4 py-2.5">
                  <span className="inline-flex items-center gap-1.5 text-slate-400">
                    <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
                    AniList Sync
                  </span>
                  <select
                    aria-label="AniList status"
                    value={anilistEntry?.status || ""}
                    disabled={syncing}
                    onChange={(e) => {
                      const val = e.target.value as MediaListStatus;
                      if (val) void handleAniListStatusChange(val);
                    }}
                    className="bg-[var(--select-bg)] border border-white/10 rounded-lg px-2 py-1 text-xs font-medium text-white focus:outline-none cursor-pointer"
                  >
                    <option value="">Not on list</option>
                    <option value="CURRENT">Watching</option>
                    <option value="PLANNING">Planning</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="PAUSED">Paused</option>
                    <option value="DROPPED">Dropped</option>
                  </select>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-12">
        {/* Episode Explorer */}
        <section className="glass-panel rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg md:text-[22px] font-semibold tracking-tight text-white">
                Episodes ({totalEpisodes})
              </h2>
              <p className="text-xs text-slate-400">
                Select any episode to watch in Sub or Dub
              </p>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 min-w-[140px] sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/55" />
                <input
                  type="search"
                  value={epQuery}
                  onChange={(e) => setEpQuery(e.target.value)}
                  placeholder="Filter episode # or title..."
                  aria-label="Filter episodes"
                  className="w-full pl-9 pr-3 py-2 rounded-full bg-white/[0.06] border border-white/10 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:border-white/35 focus:outline-none"
                />
              </div>

              {Object.values(episodeMap).some((e) => e.isFiller) && (
                <button
                  type="button"
                  onClick={() => setHideFillers((f) => !f)}
                  title={hideFillers ? "Show filler episodes" : "Hide filler episodes"}
                  aria-label={hideFillers ? "Show filler episodes" : "Hide filler episodes"}
                  className={`p-2 rounded-full border transition-colors cursor-pointer shrink-0 ${
                    hideFillers
                      ? "bg-amber-500/20 border-amber-400/50 text-amber-300"
                      : "glass-pill text-slate-300 hover:text-white"
                  }`}
                >
                  <Filter className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setHideSpoilers((s) => !s)}
                title={hideSpoilers ? "Show episode spoilers" : "Blur unwatched spoilers"}
                aria-label={hideSpoilers ? "Show episode spoilers" : "Blur unwatched spoilers"}
                className={`p-2 rounded-full border transition-colors cursor-pointer shrink-0 ${
                  hideSpoilers
                    ? "bg-white text-[#09090d] border-white"
                    : "glass-pill text-slate-300 hover:text-white"
                }`}
              >
                {hideSpoilers ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() =>
                  setEpViewMode((m) => (m === "detailed" ? "compact" : "detailed"))
                }
                title={
                  epViewMode === "detailed"
                    ? "Switch to compact grid"
                    : "Switch to detailed cards"
                }
                aria-label={
                  epViewMode === "detailed"
                    ? "Switch to compact grid"
                    : "Switch to detailed cards"
                }
                className="p-2 rounded-full glass-pill text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
              >
                {epViewMode === "detailed" ? (
                  <LayoutGrid className="h-4 w-4" />
                ) : (
                  <ImageIcon className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {chunks.length > 1 && !epQuery.trim() && (
            <div className="flex flex-wrap gap-2">
              {chunks.map((chunk, i) => (
                <button
                  key={chunk.label}
                  type="button"
                  onClick={() => setChunkIndex(i)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    i === chunkIndex
                      ? "bg-white text-[#09090d]"
                      : "glass-pill text-slate-300 hover:text-white"
                  }`}
                >
                  {chunk.label}
                </button>
              ))}
            </div>
          )}

          {epViewMode === "compact" ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2.5">
              {visibleEpisodes
                .filter((ep) => !hideFillers || !episodeMap[ep]?.isFiller)
                .map((ep) => (
                  <EpisodeCard
                    key={ep}
                    animeId={anime.id}
                    episode={ep}
                    watched={isEpisodeWatched(anime.id, ep)}
                    epMeta={episodeMap[ep]}
                    streamTitle={anime.streamingEpisodes?.[ep - 1]?.title}
                    fallbackImage={anime.bannerImage || cover}
                    progressPct={getEpisodeProgress(anime.id, ep)?.pct}
                    compact
                  />
                ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {visibleEpisodes
                .filter((ep) => !hideFillers || !episodeMap[ep]?.isFiller)
                .map((ep) => {
                  const streamMeta = anime.streamingEpisodes?.[ep - 1];
                  return (
                    <EpisodeCard
                      key={ep}
                      animeId={anime.id}
                      episode={ep}
                      watched={isEpisodeWatched(anime.id, ep)}
                      epMeta={episodeMap[ep]}
                      streamTitle={streamMeta?.title}
                      streamThumbnail={streamMeta?.thumbnail}
                      fallbackImage={anime.bannerImage || cover}
                      progressPct={getEpisodeProgress(anime.id, ep)?.pct}
                      hideSpoilers={hideSpoilers}
                    />
                  );
                })}
            </div>
          )}
        </section>

        {/* Circular Cast Rail (BoredFlix style) */}
        {anime.characters?.edges?.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-lg md:text-[22px] font-semibold tracking-tight text-white">
              Cast
            </h2>
            <div className="carousel-track gap-4 sm:gap-6">
              {anime.characters.edges.slice(0, 12).map((edge) => {
                const va = edge.voiceActors?.[0];
                return (
                  <div
                    key={edge.id}
                    className="w-24 sm:w-28 shrink-0 text-center space-y-2"
                  >
                    <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden bg-white/[0.04] ring-1 ring-white/15 mx-auto">
                      <img
                        src={edge.node.image?.medium || "/placeholder-poster.svg"}
                        alt={edge.node.name.full}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold text-white line-clamp-1">
                        {edge.node.name.full}
                      </p>
                      <p className="text-[11px] text-slate-400 line-clamp-1 capitalize">
                        {va ? va.name.full : edge.role.toLowerCase()}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Relations */}
        {anime.relations?.edges?.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-lg md:text-[22px] font-semibold tracking-tight text-white">
              Related Works
            </h2>
            <div className="carousel-track gap-3">
              {anime.relations.edges
                .filter((r) => r.node && !r.node.isAdult && r.node.format)
                .slice(0, 12)
                .map((rel, idx) => (
                  <Link
                    key={`${rel.node.id}-${idx}`}
                    href={`/anime/${rel.node.id}`}
                    prefetch={false}
                    className="w-[136px] sm:w-[162px] shrink-0 flex flex-col group"
                  >
                    <div className="keep-dark relative aspect-[2/3] rounded-xl overflow-hidden bg-white/[0.04] ring-1 ring-white/10 group-hover:ring-white/30 transition-all">
                      <img
                        src={getBestCover(rel.node)}
                        alt={getDisplayTitle(rel.node.title)}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-md text-[10px] font-semibold uppercase text-white">
                        {rel.relationType.replace(/_/g, " ")}
                      </span>
                    </div>
                    <div className="pt-2 flex-1 flex flex-col justify-between">
                      <p className="text-xs font-semibold text-white line-clamp-2 min-h-[2rem] group-hover:text-white/80 transition-colors">
                        {getDisplayTitle(rel.node.title)}
                      </p>
                    </div>
                  </Link>
                ))}
            </div>
          </section>
        )}

        {recommendations.length > 0 && (
          <AnimeCarousel
            title="You May Also Like"
            items={recommendations}
          />
        )}
      </div>

      <TrailerModal
        trailerId={anime.trailer?.id || null}
        trailerSite={anime.trailer?.site || null}
        title={title}
        open={trailerOpen}
        onClose={() => setTrailerOpen(false)}
      />
    </div>
  );
}
