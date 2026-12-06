"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type {
  AnimeSummary,
  BookmarkItem,
  ContinueWatchingItem,
  LocalWatchStatus,
  PlayerPreferences,
} from "@/types/anime";
import {
  DEFAULT_PLAYER_PREFS,
  loadBookmarks,
  loadContinueWatching,
  loadPlayerPrefs,
  loadWatchedEpisodes,
  saveBookmarks,
  saveContinueWatching,
  savePlayerPrefs,
  saveWatchedEpisodes,
} from "@/lib/storage";
import { getBestCover, getDisplayTitle } from "@/lib/utils";

interface LibraryContextValue {
  hydrated: boolean;
  continueWatching: ContinueWatchingItem[];
  bookmarks: BookmarkItem[];
  watchedEpisodes: Record<number, number[]>;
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
  updatePrefs: (patch: Partial<PlayerPreferences>) => void;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [continueWatching, setContinueWatching] = useState<ContinueWatchingItem[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [watchedEpisodes, setWatchedEpisodes] = useState<Record<number, number[]>>({});
  const [prefs, setPrefs] = useState<PlayerPreferences>(DEFAULT_PLAYER_PREFS);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      setContinueWatching(loadContinueWatching());
      setBookmarks(loadBookmarks());
      setWatchedEpisodes(loadWatchedEpisodes());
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
