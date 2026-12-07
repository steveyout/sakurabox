"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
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
      {/* Banner Header */}
      <section className="relative pt-24 sm:pt-32 pb-8 overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <img
            src={anime.bannerImage || cover}
            alt=""
            className="h-full w-full object-cover opacity-35 blur-sm scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#07070d]/70 via-[#07070d]/85 to-[#07070d]" />
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="glass-panel-strong rounded-3xl p-5 sm:p-8 flex flex-col md:flex-row gap-6 sm:gap-8">
            {/* Poster */}
            <div className="w-44 sm:w-56 shrink-0 mx-auto md:mx-0">
              <div className="aspect-[3/4.3] rounded-2xl overflow-hidden border border-white/15 shadow-2xl">
                <img
                  src={cover}
                  alt={title}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            {/* Metadata & Actions */}
            <div className="flex-1 min-w-0 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                <span className="px-2.5 py-1 rounded-full bg-[#ff6b9d]/20 border border-[#ff6b9d]/40 text-[#ff6b9d]">
                  {formatFormat(anime.format)}
                </span>
                <span className="px-2.5 py-1 rounded-full glass-pill text-slate-200">
                  {formatStatus(anime.status)}
                </span>
                {anime.season && anime.seasonYear && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full glass-pill text-slate-300">
                    <Calendar className="h-3.5 w-3.5 text-[#a78bfa]" />
                    {anime.season.charAt(0) + anime.season.slice(1).toLowerCase()} {anime.seasonYear}
                  </span>
                )}
                {anime.averageScore && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full glass-pill text-amber-300">
                    <Star className="h-3.5 w-3.5 fill-amber-300" />
                    {(anime.averageScore / 10).toFixed(1)} / 10
                  </span>
                )}
                {anime.duration && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full glass-pill text-slate-300">
                    <Clock className="h-3.5 w-3.5" />
                    {anime.duration} min
                  </span>
                )}
              </div>

              <div>
                <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
                  {title}
                </h1>
                {anime.title.romaji && anime.title.romaji !== title && (
                  <p className="mt-1 text-sm text-slate-400">
                    {anime.title.romaji}
                  </p>
                )}
              </div>

              {anime.nextAiringEpisode && (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-xs font-medium text-emerald-300">
                  <Tv className="h-3.5 w-3.5" />
                  Episode {anime.nextAiringEpisode.episode} airs in{" "}
                  {formatCountdown(anime.nextAiringEpisode.timeUntilAiring)}
                </div>
              )}

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed whitespace-pre-line">
                {synopsis || "No synopsis available."}
              </p>

              {/* Genres & Studios */}
              <div className="flex flex-wrap items-center gap-2">
                {anime.genres.map((g) => (
                  <Link
                    key={g}
                    href={`/browse?genre=${encodeURIComponent(g)}`}
                    prefetch={false}
                    className="px-2.5 py-1 rounded-xl bg-white/[0.05] border border-white/10 text-xs text-slate-200 hover:border-[#ff6b9d]/50 transition-colors"
                  >
                    {g}
                  </Link>
                ))}
                {studios.length > 0 && (
                  <span className="text-xs text-slate-400 ml-1">
                    Studio: <strong className="text-slate-200">{studios.join(", ")}</strong>
                  </span>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  href={`/watch/${anime.id}/${startEp}`}
                  prefetch={false}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl sakura-gradient-btn text-sm font-semibold text-white"
                >
                  <Play className="h-4 w-4 fill-white" />
                  {resumeItem ? `Continue Episode ${startEp}` : "Watch Episode 1"}
                </Link>

                {anime.trailer?.id && (
                  <button
                    type="button"
                    onClick={() => setTrailerOpen(true)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl glass-pill text-sm font-semibold text-white hover:border-[#a78bfa]/60 transition-colors cursor-pointer"
                  >
                    <Film className="h-4 w-4 text-[#a78bfa]" />
                    Trailer
                  </button>
                )}

                <ShareButton
                  title={`${title} — SakuraBox`}
                  text={`Watch ${title} in HD Sub & Dub on SakuraBox`}
                  path={`/anime/${anime.id}`}
                />

                {/* Local Watchlist Status */}
                <div className="inline-flex items-center gap-1.5 glass-pill rounded-2xl px-3 py-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      bookmarked
                        ? removeBookmark(anime.id)
                        : handleLocalStatusChange("PLANNING")
                    }
                    className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-xl cursor-pointer ${
                      bookmarked ? "text-[#ff6b9d]" : "text-slate-200 hover:text-white"
                    }`}
                  >
                    {bookmarked ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Bookmark className="h-4 w-4" />
                    )}
                    {bookmarked ? "Saved" : "Bookmark"}
                  </button>
                  <select
                    aria-label="Local watchlist status"
                    value={bookmark?.status || ""}
                    onChange={(e) => {
                      const val = e.target.value as LocalWatchStatus;
                      if (val) handleLocalStatusChange(val);
                    }}
                    className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
                  >
                    <option value="" className="bg-[#0e0f1c]">
                      Set status...
                    </option>
                    <option value="WATCHING" className="bg-[#0e0f1c]">
                      Watching
                    </option>
                    <option value="PLANNING" className="bg-[#0e0f1c]">
                      Plan to Watch
                    </option>
                    <option value="COMPLETED" className="bg-[#0e0f1c]">
                      Completed
                    </option>
                    <option value="PAUSED" className="bg-[#0e0f1c]">
                      Paused
                    </option>
                    <option value="DROPPED" className="bg-[#0e0f1c]">
                      Dropped
                    </option>
                  </select>
                </div>

                {/* AniList Account Sync */}
                {authenticated && (
                  <div className="inline-flex items-center gap-2 glass-pill rounded-2xl px-3.5 py-2 border-[#a78bfa]/40">
                    <RefreshCw
                      className={`h-3.5 w-3.5 text-[#a78bfa] ${syncing ? "animate-spin" : ""}`}
                    />
                    <span className="text-xs text-slate-300">AniList:</span>
                    <select
                      aria-label="AniList status"
                      value={anilistEntry?.status || ""}
                      disabled={syncing}
                      onChange={(e) => {
                        const val = e.target.value as MediaListStatus;
                        if (val) void handleAniListStatusChange(val);
                      }}
                      className="bg-transparent text-xs font-medium text-white focus:outline-none cursor-pointer"
                    >
                      <option value="" className="bg-[#0e0f1c]">
                        Not on list
                      </option>
                      <option value="CURRENT" className="bg-[#0e0f1c]">
                        Watching
                      </option>
                      <option value="PLANNING" className="bg-[#0e0f1c]">
                        Planning
                      </option>
                      <option value="COMPLETED" className="bg-[#0e0f1c]">
                        Completed
                      </option>
                      <option value="PAUSED" className="bg-[#0e0f1c]">
                        Paused
                      </option>
                      <option value="DROPPED" className="bg-[#0e0f1c]">
                        Dropped
                      </option>
                    </select>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-12">
        {/* Episode Explorer */}
        <section className="glass-panel rounded-3xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                Episodes ({totalEpisodes})
              </h2>
              <p className="text-xs text-slate-400">
                Select any episode to watch in Sub or Dub
              </p>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 min-w-[140px] sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#ff6b9d]" />
                <input
                  type="search"
                  value={epQuery}
                  onChange={(e) => setEpQuery(e.target.value)}
                  placeholder="Filter episode # or title..."
                  aria-label="Filter episodes"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/[0.05] border border-white/10 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:border-[#ff6b9d]/50 focus:outline-none"
                />
              </div>

              {Object.values(episodeMap).some((e) => e.isFiller) && (
                <button
                  type="button"
                  onClick={() => setHideFillers((f) => !f)}
                  title={hideFillers ? "Show filler episodes" : "Hide filler episodes"}
                  aria-label={hideFillers ? "Show filler episodes" : "Hide filler episodes"}
                  className={`p-2 rounded-xl border transition-colors cursor-pointer shrink-0 ${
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
                className={`p-2 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                  hideSpoilers
                    ? "bg-[#ff6b9d]/20 border-[#ff6b9d]/50 text-[#ff6b9d]"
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
                className="p-2 rounded-xl glass-pill text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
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
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    i === chunkIndex
                      ? "bg-[#ff6b9d]/25 border border-[#ff6b9d]/50 text-white"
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

        {/* Characters */}
        {anime.characters?.edges?.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white flex items-center gap-2.5">
              <span className="h-5 w-1 rounded-full bg-gradient-to-b from-[#ff6b9d] to-[#a78bfa]" />
              Characters &amp; Voice Cast
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {anime.characters.edges.slice(0, 9).map((edge) => {
                const va = edge.voiceActors?.[0];
                return (
                  <div
                    key={edge.id}
                    className="glass-card rounded-2xl p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={edge.node.image?.medium || "/placeholder-poster.svg"}
                        alt={edge.node.name.full}
                        className="h-14 w-11 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {edge.node.name.full}
                        </p>
                        <p className="text-xs text-slate-400 capitalize">
                          {edge.role.toLowerCase()}
                        </p>
                      </div>
                    </div>

                    {va && (
                      <div className="flex items-center gap-2.5 text-right min-w-0">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-200 truncate">
                            {va.name.full}
                          </p>
                          <p className="text-[11px] text-slate-400">Japanese</p>
                        </div>
                        <img
                          src={va.image?.medium || "/placeholder-poster.svg"}
                          alt={va.name.full}
                          className="h-12 w-10 rounded-xl object-cover shrink-0"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Relations */}
        {anime.relations?.edges?.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white flex items-center gap-2.5">
              <span className="h-5 w-1 rounded-full bg-gradient-to-b from-[#ff6b9d] to-[#a78bfa]" />
              Related Works
            </h2>
            <div className="carousel-track">
              {anime.relations.edges
                .filter((r) => r.node && !r.node.isAdult && r.node.format)
                .slice(0, 12)
                .map((rel, idx) => (
                  <Link
                    key={`${rel.node.id}-${idx}`}
                    href={`/anime/${rel.node.id}`}
                    prefetch={false}
                    className="w-[155px] shrink-0 flex flex-col glass-card rounded-2xl overflow-hidden group"
                  >
                    <div className="relative aspect-[3/4.2] bg-slate-900">
                      <img
                        src={getBestCover(rel.node)}
                        alt={getDisplayTitle(rel.node.title)}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-lg bg-black/70 backdrop-blur-md text-[10px] font-semibold uppercase text-[#ff6b9d]">
                        {rel.relationType.replace(/_/g, " ")}
                      </span>
                    </div>
                    <div className="p-2.5 flex-1 flex flex-col justify-between">
                      <p className="text-xs font-semibold text-white line-clamp-2 min-h-[2rem] group-hover:text-[#ff6b9d] transition-colors">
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
