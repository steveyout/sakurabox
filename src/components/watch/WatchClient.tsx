"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Filter,
  Image as ImageIcon,
  LayoutGrid,
  Search,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLibrary } from "@/context/LibraryContext";
import { SakuraPlayer } from "@/components/player/SakuraPlayer";
import { SourceSelector } from "@/components/watch/SourceSelector";
import { EpisodeCard } from "@/components/anime/EpisodeCard";
import { ShareButton } from "@/components/ui/ShareButton";
import {
  getAltTitle,
  getBestCover,
  getDisplayTitle,
} from "@/lib/utils";
import type {
  AnimeDetail,
  AnimeProviderMeta,
  EpisodeMeta,
  SkipSegment,
  StreamScrapeResponse,
  StreamSource,
  StreamSubtitle,
} from "@/types/anime";

interface WatchClientProps {
  anime: AnimeDetail;
  episode: number;
}

function sanitizeTitleParam(raw: string): string {
  return raw
    .replace(/['’"`<>\\;|{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function formatPremiereDate(
  startDate?: { year: number | null; month: number | null; day: number | null } | null
): string | null {
  if (!startDate?.year) return null;
  if (!startDate.month) return String(startDate.year);
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const monthLabel = months[startDate.month - 1];
  if (!monthLabel) return String(startDate.year);
  if (startDate.day) return `${monthLabel} ${startDate.day}, ${startDate.year}`;
  return `${monthLabel} ${startDate.year}`;
}

export function WatchClient({ anime, episode }: WatchClientProps) {
  const router = useRouter();
  const { authenticated, getEntryForMedia, syncMediaEntry } = useAuth();
  const {
    hydrated,
    continueWatching,
    prefs,
    updatePrefs,
    upsertContinueWatching,
    markEpisodeWatched,
    isEpisodeWatched,
    setEpisodeProgress,
    getEpisodeProgress,
  } = useLibrary();

  const [audio, setAudio] = useState<"sub" | "dub">(prefs.audio);
  const [selectedProvider, setSelectedProvider] = useState<string>(prefs.provider);
  const didHydratePrefsRef = useRef(false);
  const [providers, setProviders] = useState<AnimeProviderMeta[]>([]);
  const [sources, setSources] = useState<StreamSource[]>([]);
  const [subtitles, setSubtitles] = useState<StreamSubtitle[]>([]);
  const [skipSegments, setSkipSegments] = useState<SkipSegment[]>([]);
  const [activeSourceIndex, setActiveSourceIndex] = useState(0);
  const [loadingStream, setLoadingStream] = useState(true);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [refreshCount, setRefreshCount] = useState(0);
  const [streamMeta, setStreamMeta] = useState<{
    providerName?: string;
    cached?: boolean;
    duration?: string;
  }>({});
  const [theaterMode, setTheaterMode] = useState(false);
  const [epFilter, setEpFilter] = useState("");
  const [episodeMap, setEpisodeMap] = useState<Record<number, EpisodeMeta>>({});
  const [epViewMode, setEpViewMode] = useState<"detailed" | "compact">("detailed");
  const [hideSpoilers, setHideSpoilers] = useState(false);
  const [hideFillers, setHideFillers] = useState(false);
  const [forceCheckUnreleased, setForceCheckUnreleased] = useState(false);
  const [syncedEpisodeBadge, setSyncedEpisodeBadge] = useState<number | null>(null);
  const [selectedChunk, setSelectedChunk] = useState(() =>
    Math.floor((episode - 1) / 50)
  );
  const [failoverResumeTime, setFailoverResumeTime] = useState<number | null>(null);
  const syncedAniListRef = useRef(false);
  const prewarmedEpRef = useRef<number | null>(null);
  const activeEpisodeRef = useRef<HTMLDivElement>(null);
  const episodeScrollRef = useRef<HTMLDivElement>(null);
  const triedProvidersRef = useRef<Set<string>>(new Set());
  const autoFailoverCountRef = useRef(0);
  const activeProviderIdRef = useRef<string>("");
  const providersRef = useRef<AnimeProviderMeta[]>([]);

  useEffect(() => {
    providersRef.current = providers;
  }, [providers]);

  // Reset failover state when changing anime, episode, or audio mode
  useEffect(() => {
    triedProvidersRef.current.clear();
    autoFailoverCountRef.current = 0;
    activeProviderIdRef.current = "";
    prewarmedEpRef.current = null;
  }, [anime.id, episode, audio]);

  // Clear failover timestamp only when switching to another anime or episode
  useEffect(() => {
    const t = setTimeout(() => setFailoverResumeTime(null), 0);
    return () => clearTimeout(t);
  }, [anime.id, episode]);

  // Apply persisted audio/provider preference once localStorage hydrates
  useEffect(() => {
    if (!hydrated || didHydratePrefsRef.current) return;
    didHydratePrefsRef.current = true;
    const t = setTimeout(() => {
      setAudio(prefs.audio);
      setSelectedProvider(prefs.provider);
    }, 0);
    return () => clearTimeout(t);
  }, [hydrated, prefs.audio, prefs.provider]);

  // Keep chunk dropdown synced when episode changes
  useEffect(() => {
    const nextChunk = Math.floor((episode - 1) / 50);
    const t = setTimeout(() => {
      setSelectedChunk(nextChunk);
    }, 0);
    return () => clearTimeout(t);
  }, [episode]);

  const title = getDisplayTitle(anime.title);
  const altTitle = getAltTitle(anime.title);
  const cover = getBestCover(anime);
  const isUnreleased =
    anime.status === "NOT_YET_RELEASED" && !anime.streamingEpisodes?.length;
  const premiereDateLabel = formatPremiereDate(anime.startDate);

  const totalEpisodes = useMemo(() => {
    if (anime.episodes && anime.episodes > 0) return anime.episodes;
    if (anime.nextAiringEpisode?.episode && anime.nextAiringEpisode.episode > 1) {
      return anime.nextAiringEpisode.episode - 1;
    }
    if (anime.streamingEpisodes?.length) return anime.streamingEpisodes.length;
    if (isUnreleased) return 0;
    return Math.max(12, episode);
  }, [anime, episode, isUnreleased]);

  const savedEntry = continueWatching.find(
    (c) => c.anilistId === anime.id && c.episode === episode
  );
  const epProgressRecord = getEpisodeProgress(anime.id, episode);
  const initialResumeTime = epProgressRecord?.timestamp || savedEntry?.timestamp || 0;

  // Fetch available anime providers
  useEffect(() => {
    fetch("/api/providers")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.providers)) {
          setProviders(data.providers);
        }
      })
      .catch(() => {});
  }, []);

  const tryFailoverProvider = useCallback(
    (candidateList?: AnimeProviderMeta[]) => {
      if (autoFailoverCountRef.current >= 2) return false;
      const list = candidateList?.length ? candidateList : providersRef.current;
      if (!list.length) return false;

      if (activeProviderIdRef.current) {
        triedProvidersRef.current.add(activeProviderIdRef.current);
      }
      const next = list.find((p) => !triedProvidersRef.current.has(p.id));
      if (!next) return false;

      autoFailoverCountRef.current += 1;
      triedProvidersRef.current.add(next.id);
      activeProviderIdRef.current = next.id;
      setSelectedProvider(next.id);
      return true;
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    syncedAniListRef.current = false;

    if (isUnreleased && !forceCheckUnreleased) {
      const t = setTimeout(() => {
        if (cancelled) return;
        setSources([]);
        setSubtitles([]);
        setLoadingStream(false);
        setStreamError(
          premiereDateLabel
            ? `This anime hasn't aired yet (Premieres ${premiereDateLabel}).`
            : "This anime hasn't aired yet."
        );
      }, 0);
      return () => {
        cancelled = true;
        clearTimeout(t);
      };
    }

    const safeTitle = sanitizeTitleParam(title);
    const safeAltTitle = altTitle ? sanitizeTitleParam(altTitle) : "";

    const params = new URLSearchParams({
      anilistId: String(anime.id),
      ep: String(episode),
      audio,
      title: safeTitle || title,
    });
    if (safeAltTitle) params.set("altTitle", safeAltTitle);
    if (anime.idMal) params.set("malId", String(anime.idMal));
    if (selectedProvider) params.set("provider", selectedProvider);
    if (refreshCount > 0) params.set("refresh", "true");

    void Promise.resolve().then(async () => {
      if (cancelled) return;
      setLoadingStream(true);
      setStreamError(null);
      try {
        let res: Response | null = null;
        let rawText = "";
        let data: StreamScrapeResponse | null = null;

        for (let attempt = 0; attempt < 2; attempt += 1) {
          if (cancelled) return;
          res = await fetch(`/api/stream?${params.toString()}`, {
            cache: "no-store",
          });
          rawText = await res.text();
          if (cancelled) return;

          try {
            data = JSON.parse(rawText) as StreamScrapeResponse;
          } catch {
            data = null;
          }

          const shouldRetry =
            attempt === 0 &&
            (!data || res.status === 502 || res.status === 503 || res.status === 504);
          if (!shouldRetry) break;

          await new Promise((resolve) => setTimeout(resolve, 1500));
        }

        if (!res || !data) {
          setSources([]);
          setSubtitles([]);
          const isTimeoutOrHtml =
            !res ||
            res.status === 502 ||
            res.status === 503 ||
            res.status === 504 ||
            rawText.trimStart().startsWith("<");
          setStreamError(
            isTimeoutOrHtml
              ? "Stream server timed out while loading this episode. Click Refresh or try another server below."
              : `Stream lookup failed (HTTP ${res?.status ?? 502}).`
          );
          return;
        }

        if (
          Array.isArray(data.available_providers) &&
          data.available_providers.length > 0
        ) {
          providersRef.current = data.available_providers;
          setProviders(data.available_providers);
        }

        const resolvedProviderId = data.provider || selectedProvider;
        if (resolvedProviderId) {
          activeProviderIdRef.current = resolvedProviderId;
          triedProvidersRef.current.add(resolvedProviderId);
        }

        if (!res.ok || !data.success || !data.sources?.length) {
          setSources([]);
          setSubtitles([]);
          if (tryFailoverProvider(data.available_providers)) {
            return;
          }
          setStreamError(data.error || "No streams found for this episode.");
          return;
        }

        setSources(data.sources);
        setSubtitles(
          data.subtitles?.length ? data.subtitles : data.captions || []
        );
        setActiveSourceIndex(0);
        setStreamMeta({
          providerName: data.providerLabel || data.providerName || data.provider,
          cached: data.cached,
          duration: data.duration,
        });
      } catch (err) {
        if (cancelled) return;
        setSources([]);
        setSubtitles([]);
        if (tryFailoverProvider()) {
          return;
        }
        setStreamError(
          err instanceof Error && !/unexpected token|not valid json/i.test(err.message)
            ? err.message
            : "Stream server timed out while loading this episode. Click Refresh or try another server below."
        );
      } finally {
        if (!cancelled) setLoadingStream(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    anime.id,
    anime.idMal,
    episode,
    audio,
    title,
    altTitle,
    selectedProvider,
    refreshCount,
    isUnreleased,
    forceCheckUnreleased,
    premiereDateLabel,
    tryFailoverProvider,
  ]);

  // Fetch IntroDB / AniSkip skip segments for this episode
  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      anilistId: String(anime.id),
      ep: String(episode),
    });
    if (anime.idMal) params.set("malId", String(anime.idMal));

    fetch(`/api/skip?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && Array.isArray(data?.segments)) {
          setSkipSegments(data.segments);
        }
      })
      .catch(() => {
        if (!cancelled) setSkipSegments([]);
      });

    return () => {
      cancelled = true;
    };
  }, [anime.id, anime.idMal, episode]);

  // Fetch rich episode metadata (titles, thumbnails, synopses, air dates, filler flags)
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

  // Auto-scroll active episode ONLY inside the sidebar container (never scroll the page window)
  useEffect(() => {
    const t = setTimeout(() => {
      const container = episodeScrollRef.current;
      const item = activeEpisodeRef.current;
      if (!container || !item) return;
      const itemTop = item.offsetTop - container.offsetTop;
      const targetTop = Math.max(
        0,
        itemTop - container.clientHeight / 2 + item.clientHeight / 2
      );
      if (Math.abs(container.scrollTop - targetTop) > 12) {
        container.scrollTo({ top: targetTop, behavior: "smooth" });
      }
    }, 120);
    return () => clearTimeout(t);
  }, [episode, epViewMode, selectedChunk]);

  const handleStreamFailure = useCallback(
    (resumeAt?: number) => {
      if (resumeAt && resumeAt > 5) {
        setFailoverResumeTime(resumeAt);
      }
      if (activeSourceIndex + 1 < sources.length) {
        setActiveSourceIndex((prev) => prev + 1);
        return;
      }
      if (tryFailoverProvider()) {
        return;
      }
      setStreamError("Playback failed on this mirror. Please choose another server.");
    },
    [activeSourceIndex, sources.length, tryFailoverProvider]
  );

  const handleProgress = useCallback(
    (currentTime: number, duration: number) => {
      setEpisodeProgress(anime.id, episode, currentTime, duration);
      upsertContinueWatching({
        anilistId: anime.id,
        title,
        coverImage: cover,
        bannerImage: anime.bannerImage,
        episode,
        totalEpisodes: anime.episodes,
        timestamp: currentTime,
        duration,
        audio,
        updatedAt: Date.now(),
      });

      if (
        episode < totalEpisodes &&
        duration > 0 &&
        currentTime / duration >= 0.75 &&
        prewarmedEpRef.current !== episode + 1
      ) {
        prewarmedEpRef.current = episode + 1;
        const prewarmParams = new URLSearchParams({
          anilistId: String(anime.id),
          ep: String(episode + 1),
          audio,
          title: sanitizeTitleParam(title) || title,
        });
        const safeAlt = altTitle ? sanitizeTitleParam(altTitle) : "";
        if (safeAlt) prewarmParams.set("altTitle", safeAlt);
        if (anime.idMal) prewarmParams.set("malId", String(anime.idMal));
        if (selectedProvider) prewarmParams.set("provider", selectedProvider);
        void fetch(`/api/stream?${prewarmParams.toString()}`, {
          cache: "no-store",
        }).catch(() => {});
      }

      if (duration > 0 && currentTime / duration >= 0.8) {
        markEpisodeWatched(anime.id, episode);
        if (
          authenticated &&
          prefs.anilistAutoSync &&
          !syncedAniListRef.current
        ) {
          const existing = getEntryForMedia(anime.id);
          if (!existing || existing.progress < episode) {
            syncedAniListRef.current = true;
            void syncMediaEntry({
              mediaId: anime.id,
              progress: episode,
              status:
                anime.episodes && episode >= anime.episodes
                  ? "COMPLETED"
                  : "CURRENT",
            }).then((ok) => {
              if (ok) setSyncedEpisodeBadge(episode);
            });
          }
        }
      }
    },
    [
      setEpisodeProgress,
      upsertContinueWatching,
      anime,
      title,
      altTitle,
      cover,
      episode,
      totalEpisodes,
      audio,
      selectedProvider,
      markEpisodeWatched,
      authenticated,
      prefs.anilistAutoSync,
      getEntryForMedia,
      syncMediaEntry,
    ]
  );

  const hasPrevEpisode = episode > 1;
  const hasNextEpisode = episode < totalEpisodes;

  const goToEpisode = useCallback(
    (epNum: number) => {
      router.push(`/watch/${anime.id}/${epNum}`);
    },
    [router, anime.id]
  );

  const epChunks = useMemo(() => {
    const out: Array<{ start: number; end: number; label: string }> = [];
    for (let s = 1; s <= totalEpisodes; s += 50) {
      const e = Math.min(totalEpisodes, s + 49);
      out.push({ start: s, end: e, label: `${s} - ${e}` });
    }
    return out;
  }, [totalEpisodes]);

  const activeChunk = epChunks[selectedChunk] || epChunks[0];

  const hasFillers = useMemo(
    () => Object.values(episodeMap).some((e) => e.isFiller),
    [episodeMap]
  );

  const episodeList = useMemo(() => {
    const q = epFilter.trim().toLowerCase();
    const arr: number[] = [];
    if (q) {
      for (let i = 1; i <= totalEpisodes; i += 1) {
        const epMeta = episodeMap[i];
        if (hideFillers && epMeta?.isFiller && i !== episode) continue;
        const streamTitle = anime.streamingEpisodes?.[i - 1]?.title?.toLowerCase() || "";
        const apiTitle = epMeta?.title?.toLowerCase() || "";
        if (
          String(i).includes(q) ||
          streamTitle.includes(q) ||
          apiTitle.includes(q)
        ) {
          arr.push(i);
        }
      }
      return arr.slice(0, 100);
    }

    const start = activeChunk?.start || 1;
    const end = activeChunk?.end || totalEpisodes;
    for (let i = start; i <= end; i += 1) {
      if (hideFillers && episodeMap[i]?.isFiller && i !== episode) continue;
      arr.push(i);
    }
    return arr;
  }, [
    totalEpisodes,
    epFilter,
    anime.streamingEpisodes,
    episodeMap,
    activeChunk,
    hideFillers,
    episode,
  ]);

  return (
    <div className="mx-auto max-w-[1540px] px-3 sm:px-6 pt-24 sm:pt-28 space-y-6">
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={`/anime/${anime.id}`}
            prefetch={false}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-pill text-xs sm:text-sm font-medium text-slate-200 hover:text-white shrink-0"
          >
            <ArrowLeft className="h-4 w-4 text-white" />
            Details
          </Link>
          <div className="min-w-0">
            <h1 className="font-display text-base sm:text-xl font-bold text-white truncate">
              {title}
            </h1>
            <p className="text-xs text-slate-400">
              Episode {episode} {totalEpisodes ? `of ${totalEpisodes}` : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ShareButton
            compact
            title={`${title} Episode ${episode} — SakuraBox`}
            text={`Watch ${title} Episode ${episode} in HD Sub & Dub on SakuraBox`}
            path={`/watch/${anime.id}/${episode}`}
          />
          <button
            type="button"
            disabled={!hasPrevEpisode}
            onClick={() => goToEpisode(episode - 1)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl glass-pill text-xs font-medium text-slate-200 hover:text-white disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </button>
          <button
            type="button"
            disabled={!hasNextEpisode}
            onClick={() => goToEpisode(episode + 1)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl glass-pill text-xs font-medium text-slate-200 hover:text-white disabled:opacity-40 cursor-pointer"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Theater / Split Grid */}
      <div
        className={`grid gap-6 ${
          theaterMode ? "grid-cols-1" : "grid-cols-1 xl:grid-cols-[1fr_410px]"
        }`}
      >
        <div className="space-y-4 min-w-0">
          <SakuraPlayer
            sources={sources}
            activeSourceIndex={activeSourceIndex}
            onSelectSource={setActiveSourceIndex}
            providerLabel={streamMeta.providerName}
            subtitles={subtitles}
            skipSegments={skipSegments}
            autoSkipIntro={prefs.autoSkipIntro}
            autoSkipOutro={prefs.autoSkipOutro}
            poster={anime.bannerImage || cover}
            accentColor={anime.coverImage?.color}
            title={title}
            episode={episode}
            hasNextEpisode={hasNextEpisode}
            onNextEpisode={() => goToEpisode(episode + 1)}
            hasPrevEpisode={hasPrevEpisode}
            onPrevEpisode={() => goToEpisode(episode - 1)}
            initialTime={failoverResumeTime ?? initialResumeTime}
            ambientMode={prefs.ambientMode}
            onToggleAmbient={() => updatePrefs({ ambientMode: !prefs.ambientMode })}
            theaterMode={theaterMode}
            onToggleTheater={() => setTheaterMode((t) => !t)}
            autoPlay={prefs.autoPlay}
            autoNext={prefs.autoNext}
            subtitleSize={prefs.subtitleSize}
            onChangeSubtitleSize={(subtitleSize) => updatePrefs({ subtitleSize })}
            subtitleColor={prefs.subtitleColor}
            onChangeSubtitleColor={(subtitleColor) => updatePrefs({ subtitleColor })}
            subtitleBgOpacity={prefs.subtitleBgOpacity}
            onChangeSubtitleBgOpacity={(subtitleBgOpacity) =>
              updatePrefs({ subtitleBgOpacity })
            }
            subtitlePosition={prefs.subtitlePosition}
            onChangeSubtitlePosition={(subtitlePosition) =>
              updatePrefs({ subtitlePosition })
            }
            onProgress={handleProgress}
            onStreamFailure={handleStreamFailure}
            loadingStream={loadingStream}
            streamError={streamError}
          />

          <SourceSelector
            audio={audio}
            onChangeAudio={(nextAudio) => {
              triedProvidersRef.current.clear();
              autoFailoverCountRef.current = 0;
              activeProviderIdRef.current = "";
              setAudio(nextAudio);
              updatePrefs({ audio: nextAudio });
            }}
            providers={providers}
            selectedProvider={selectedProvider}
            onSelectProvider={(providerId) => {
              triedProvidersRef.current.clear();
              autoFailoverCountRef.current = 0;
              activeProviderIdRef.current = providerId;
              setSelectedProvider(providerId);
              updatePrefs({ provider: providerId });
            }}
            onRefreshStream={() => {
              triedProvidersRef.current.clear();
              autoFailoverCountRef.current = 0;
              setForceCheckUnreleased(true);
              setRefreshCount((c) => c + 1);
            }}
            loading={loadingStream}
            activeProviderName={streamMeta.providerName}
            cached={streamMeta.cached}
            duration={streamMeta.duration}
          />

          {/* Player Preferences Strip */}
          <div className="glass-panel rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs.autoNext}
                  onChange={(e) => updatePrefs({ autoNext: e.target.checked })}
                  className="accent-white"
                />
                Auto-Next Episode
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs.autoSkipIntro}
                  onChange={(e) => updatePrefs({ autoSkipIntro: e.target.checked })}
                  className="accent-white"
                />
                Auto-Skip Intro
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs.autoSkipOutro}
                  onChange={(e) => updatePrefs({ autoSkipOutro: e.target.checked })}
                  className="accent-white"
                />
                Auto-Skip Outro
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs.ambientMode}
                  onChange={(e) => updatePrefs({ ambientMode: e.target.checked })}
                  className="accent-white"
                />
                <Sparkles className="h-3.5 w-3.5 text-white" />
                Ambient Cinema Glow
              </label>
              {authenticated && (
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prefs.anilistAutoSync}
                    onChange={(e) => updatePrefs({ anilistAutoSync: e.target.checked })}
                    className="accent-white"
                  />
                  AniList Auto-Sync
                </label>
              )}
              {syncedEpisodeBadge === episode && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[11px] font-medium text-emerald-300">
                  <Check className="h-3 w-3" />
                  Synced Ep {episode} to AniList
                </span>
              )}
            </div>
            <span className="text-slate-400">
              Press <kbd className="px-1.5 py-0.5 rounded bg-white/10 font-mono text-white">?</kbd> for keyboard shortcuts
            </span>
          </div>
        </div>

        {/* Episode Sidebar */}
        <aside className="glass-panel rounded-2xl p-3.5 sm:p-4 flex flex-col max-h-[480px] xl:max-h-[720px]">
          {/* Episode Toolbar */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 mb-3">
            <select
              aria-label="Episode range"
              value={selectedChunk}
              onChange={(e) => setSelectedChunk(Number(e.target.value))}
              className="px-2.5 py-2 rounded-full bg-[var(--select-bg)] border border-white/10 text-xs font-medium text-slate-100 focus:border-[var(--glass-border-hover)] focus:outline-none shrink-0 cursor-pointer"
            >
              {epChunks.map((chunk, idx) => (
                <option key={chunk.label} value={idx}>
                  {chunk.label}
                </option>
              ))}
            </select>

            <div className="relative flex-1 min-w-[130px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="search"
                value={epFilter}
                onChange={(e) => setEpFilter(e.target.value)}
                placeholder="Filter episodes..."
                aria-label="Filter episodes"
                className="w-full pl-8 pr-2.5 py-2 rounded-full bg-white/[0.06] border border-white/10 text-xs text-white placeholder:text-slate-400 focus:border-white/35 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setHideSpoilers((s) => !s)}
              title={hideSpoilers ? "Show episode spoilers" : "Blur unwatched spoilers"}
              aria-label={hideSpoilers ? "Show episode spoilers" : "Blur unwatched spoilers"}
              className={`p-2 rounded-full border transition-colors cursor-pointer shrink-0 ${
                hideSpoilers
                  ? "bg-white text-[#09090d] border-white"
                  : "bg-white/[0.06] border-white/10 text-slate-300 hover:text-white"
              }`}
            >
              {hideSpoilers ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>

            {hasFillers && (
              <button
                type="button"
                onClick={() => setHideFillers((f) => !f)}
                title={hideFillers ? "Show filler episodes" : "Hide filler episodes"}
                aria-label={hideFillers ? "Show filler episodes" : "Hide filler episodes"}
                className={`p-2 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                  hideFillers
                    ? "bg-amber-500/20 border-amber-400/50 text-amber-300"
                    : "bg-white/[0.05] border-white/10 text-slate-300 hover:text-white"
                }`}
              >
                <Filter className="h-4 w-4" />
              </button>
            )}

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
              className="p-2 rounded-xl bg-white/[0.05] border border-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
            >
              {epViewMode === "detailed" ? (
                <LayoutGrid className="h-4 w-4" />
              ) : (
                <ImageIcon className="h-4 w-4" />
              )}
            </button>
          </div>

          {episodeList.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center px-4 py-10 text-xs text-slate-400 space-y-2">
              <p className="font-medium text-slate-200">
                {epFilter.trim()
                  ? "No matching episodes found."
                  : isUnreleased
                  ? "No aired episodes yet"
                  : "No episodes available."}
              </p>
              {isUnreleased && premiereDateLabel && !epFilter.trim() && (
                <p>Scheduled premiere: {premiereDateLabel}</p>
              )}
            </div>
          ) : epViewMode === "compact" ? (
            <div
              ref={episodeScrollRef}
              className="flex-1 overflow-y-auto overscroll-contain sakura-scroll grid grid-cols-3 sm:grid-cols-4 gap-2 pr-1 content-start"
            >
              {episodeList.map((epNum) => (
                <div
                  key={epNum}
                  ref={epNum === episode ? activeEpisodeRef : undefined}
                >
                  <EpisodeCard
                    animeId={anime.id}
                    episode={epNum}
                    active={epNum === episode}
                    watched={isEpisodeWatched(anime.id, epNum)}
                    epMeta={episodeMap[epNum]}
                    streamTitle={anime.streamingEpisodes?.[epNum - 1]?.title}
                    fallbackImage={anime.bannerImage || cover}
                    progressPct={getEpisodeProgress(anime.id, epNum)?.pct}
                    compact
                  />
                </div>
              ))}
            </div>
          ) : (
            <div
              ref={episodeScrollRef}
              className="flex-1 overflow-y-auto overscroll-contain sakura-scroll space-y-2.5 pr-1"
            >
              {episodeList.map((epNum) => {
                const streamEp = anime.streamingEpisodes?.[epNum - 1];
                return (
                  <div
                    key={epNum}
                    ref={epNum === episode ? activeEpisodeRef : undefined}
                  >
                    <EpisodeCard
                      animeId={anime.id}
                      episode={epNum}
                      active={epNum === episode}
                      watched={isEpisodeWatched(anime.id, epNum)}
                      epMeta={episodeMap[epNum]}
                      streamTitle={streamEp?.title}
                      streamThumbnail={streamEp?.thumbnail}
                      fallbackImage={anime.bannerImage || cover}
                      progressPct={getEpisodeProgress(anime.id, epNum)?.pct}
                      hideSpoilers={hideSpoilers}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
