"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type {
  AnimeSummary,
  BookmarkItem,
  ContinueWatchingItem,
  EpisodeProgressRecord,
  LocalWatchStatus,
  PlayerPreferences,
} from "@/types/anime";
import {
  DEFAULT_PLAYER_PREFS,
  exportAllLibraryData,
  importAllLibraryData,
  loadBookmarks,
  loadContinueWatching,
  loadEpisodeProgress,
  loadPlayerPrefs,
  loadWatchedEpisodes,
  saveBookmarks,
  saveContinueWatching,
  saveEpisodeProgress,
  savePlayerPrefs,
  saveWatchedEpisodes,
} from "@/lib/storage";
import { getBestCover, getDisplayTitle } from "@/lib/utils";

interface LibraryContextValue {
  hydrated: boolean;
  continueWatching: ContinueWatchingItem[];
  bookmarks: BookmarkItem[];
  watchedEpisodes: Record<number, number[]>;
  episodeProgress: Record<string, EpisodeProgressRecord>;
  prefs: PlayerPreferences;
  upsertContinueWatching: (item: ContinueWatchingItem) => void;
  removeContinueWatching: (anilistId: number) => void;
  clearHistory: () => void;
  toggleBookmark: (anime: AnimeSummary, status?: LocalWatchStatus) => void;
  setBookmarkStatus: (anime: AnimeSummary, status: LocalWatchStatus) => void;
  removeBookmark: (anilistId: number) => void;
  isBookmarked: (anilistId: number) => boolean;
  getBookmark: (anilistId: number) => BookmarkItem | undefined;
  markEpisodeWatched: (anilistId: number, episode: number) => void;
  isEpisodeWatched: (anilistId: number, episode: number) => boolean;
  setEpisodeProgress: (
    anilistId: number,
    episode: number,
    timestamp: number,
    duration: number
  ) => void;
  getEpisodeProgress: (
    anilistId: number,
    episode: number
  ) => { pct: number; timestamp: number; duration: number } | null;
  exportLibrary: () => ReturnType<typeof exportAllLibraryData>;
  importLibrary: (raw: unknown) => boolean;
  updatePrefs: (patch: Partial<PlayerPreferences>) => void;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [continueWatching, setContinueWatching] = useState<ContinueWatchingItem[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [watchedEpisodes, setWatchedEpisodes] = useState<Record<number, number[]>>({});
  const [episodeProgress, setEpisodeProgressState] = useState<
    Record<string, EpisodeProgressRecord>
  >({});
  const [prefs, setPrefs] = useState<PlayerPreferences>(DEFAULT_PLAYER_PREFS);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      setContinueWatching(loadContinueWatching());
      setBookmarks(loadBookmarks());
      setWatchedEpisodes(loadWatchedEpisodes());
      setEpisodeProgressState(loadEpisodeProgress());
      setPrefs(loadPlayerPrefs());
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const upsertContinueWatching = useCallback((item: ContinueWatchingItem) => {
    setContinueWatching((prev) => {
      const next = [item, ...prev.filter((x) => x.anilistId !== item.anilistId)].slice(0, 40);
      saveContinueWatching(next);
      return next;
    });
  }, []);

  const removeContinueWatching = useCallback((anilistId: number) => {
    setContinueWatching((prev) => {
      const next = prev.filter((x) => x.anilistId !== anilistId);
      saveContinueWatching(next);
      return next;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setContinueWatching([]);
    saveContinueWatching([]);
  }, []);

  const toggleBookmark = useCallback((anime: AnimeSummary, status: LocalWatchStatus = "PLANNING") => {
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.anilistId === anime.id);
      const next = exists
        ? prev.filter((b) => b.anilistId !== anime.id)
        : [
            {
              anilistId: anime.id,
              title: getDisplayTitle(anime.title),
              coverImage: getBestCover(anime),
              format: anime.format,
              episodes: anime.episodes,
              averageScore: anime.averageScore,
              status,
              addedAt: Date.now(),
            },
            ...prev,
          ];
      saveBookmarks(next);
      return next;
    });
  }, []);

  const setBookmarkStatus = useCallback((anime: AnimeSummary, status: LocalWatchStatus) => {
    setBookmarks((prev) => {
      const rest = prev.filter((b) => b.anilistId !== anime.id);
      const next: BookmarkItem[] = [
        {
          anilistId: anime.id,
          title: getDisplayTitle(anime.title),
          coverImage: getBestCover(anime),
          format: anime.format,
          episodes: anime.episodes,
          averageScore: anime.averageScore,
          status,
          addedAt: Date.now(),
        },
        ...rest,
      ];
      saveBookmarks(next);
      return next;
    });
  }, []);

  const removeBookmark = useCallback((anilistId: number) => {
    setBookmarks((prev) => {
      const next = prev.filter((b) => b.anilistId !== anilistId);
      saveBookmarks(next);
      return next;
    });
  }, []);

  const isBookmarked = useCallback(
    (anilistId: number) => bookmarks.some((b) => b.anilistId === anilistId),
    [bookmarks]
  );

  const getBookmark = useCallback(
    (anilistId: number) => bookmarks.find((b) => b.anilistId === anilistId),
    [bookmarks]
  );

  const markEpisodeWatched = useCallback((anilistId: number, episode: number) => {
    setWatchedEpisodes((prev) => {
      const existing = prev[anilistId] || [];
      if (existing.includes(episode)) return prev;
      const next = {
        ...prev,
        [anilistId]: [...existing, episode].sort((a, b) => a - b),
      };
      saveWatchedEpisodes(next);
      return next;
    });
  }, []);

  const isEpisodeWatched = useCallback(
    (anilistId: number, episode: number) =>
      Boolean(watchedEpisodes[anilistId]?.includes(episode)),
    [watchedEpisodes]
  );

  const setEpisodeProgress = useCallback(
    (anilistId: number, episode: number, timestamp: number, duration: number) => {
      if (!Number.isFinite(duration) || duration <= 0) return;
      const key = `${anilistId}:${episode}`;
      setEpisodeProgressState((prev) => {
        const next = {
          ...prev,
          [key]: { timestamp, duration, updatedAt: Date.now() },
        };
        saveEpisodeProgress(next);
        return next;
      });
    },
    []
  );

  const getEpisodeProgress = useCallback(
    (anilistId: number, episode: number) => {
      const rec = episodeProgress[`${anilistId}:${episode}`];
      if (!rec || rec.duration <= 0) return null;
      const pct = Math.max(0, Math.min(100, (rec.timestamp / rec.duration) * 100));
      return { pct, timestamp: rec.timestamp, duration: rec.duration };
    },
    [episodeProgress]
  );

  const exportLibrary = useCallback(() => exportAllLibraryData(), []);

  const importLibrary = useCallback((raw: unknown) => {
    const imported = importAllLibraryData(raw);
    if (!imported) return false;
    setContinueWatching(imported.continueWatching);
    setBookmarks(imported.bookmarks);
    setWatchedEpisodes(imported.watchedEpisodes);
    setEpisodeProgressState(imported.episodeProgress);
    setPrefs(imported.prefs);
    return true;
  }, []);

  const updatePrefs = useCallback((patch: Partial<PlayerPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePlayerPrefs(next);
      return next;
    });
  }, []);

  return (
    <LibraryContext.Provider
      value={{
        hydrated,
        continueWatching,
        bookmarks,
        watchedEpisodes,
        episodeProgress,
        prefs,
        upsertContinueWatching,
        removeContinueWatching,
        clearHistory,
        toggleBookmark,
        setBookmarkStatus,
        removeBookmark,
        isBookmarked,
        getBookmark,
        markEpisodeWatched,
        isEpisodeWatched,
        setEpisodeProgress,
        getEpisodeProgress,
        exportLibrary,
        importLibrary,
        updatePrefs,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error("useLibrary must be used inside LibraryProvider");
  return ctx;
}
