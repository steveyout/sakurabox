import type {
  BookmarkItem,
  ContinueWatchingItem,
  EpisodeProgressRecord,
  PlayerPreferences,
} from "@/types/anime";

const KEYS = {
  CONTINUE: "sakura_box_continue_watching_v1",
  BOOKMARKS: "sakura_box_bookmarks_v1",
  WATCHED: "sakura_box_watched_episodes_v1",
  PROGRESS: "sakura_box_episode_progress_v1",
  PREFS: "sakura_box_player_prefs_v1",
};

export const DEFAULT_PLAYER_PREFS: PlayerPreferences = {
  audio: "sub",
  provider: "",
  autoPlay: true,
  autoNext: true,
  autoSkipIntro: false,
  autoSkipOutro: false,
  ambientMode: true,
  subtitleSize: "md",
  subtitleColor: "white",
  subtitleBgOpacity: "medium",
  subtitlePosition: "bottom",
  anilistAutoSync: true,
};

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadContinueWatching(): ContinueWatchingItem[] {
  return safeRead<ContinueWatchingItem[]>(KEYS.CONTINUE, []).sort(
    (a, b) => b.updatedAt - a.updatedAt
  );
}

export function saveContinueWatching(items: ContinueWatchingItem[]): void {
  safeWrite(KEYS.CONTINUE, items.slice(0, 40));
}

export function loadBookmarks(): BookmarkItem[] {
  return safeRead<BookmarkItem[]>(KEYS.BOOKMARKS, []).sort(
    (a, b) => b.addedAt - a.addedAt
  );
}

export function saveBookmarks(items: BookmarkItem[]): void {
  safeWrite(KEYS.BOOKMARKS, items);
}

export function loadWatchedEpisodes(): Record<number, number[]> {
  return safeRead<Record<number, number[]>>(KEYS.WATCHED, {});
}

export function saveWatchedEpisodes(map: Record<number, number[]>): void {
  safeWrite(KEYS.WATCHED, map);
}

export function loadPlayerPrefs(): PlayerPreferences {
  return {
    ...DEFAULT_PLAYER_PREFS,
    ...safeRead<Partial<PlayerPreferences>>(KEYS.PREFS, {}),
  };
}

export function savePlayerPrefs(prefs: PlayerPreferences): void {
  safeWrite(KEYS.PREFS, prefs);
}

export function loadEpisodeProgress(): Record<string, EpisodeProgressRecord> {
  return safeRead<Record<string, EpisodeProgressRecord>>(KEYS.PROGRESS, {});
}

export function saveEpisodeProgress(
  map: Record<string, EpisodeProgressRecord>
): void {
  const entries = Object.entries(map);
  if (entries.length > 500) {
    entries.sort((a, b) => b[1].updatedAt - a[1].updatedAt);
    safeWrite(KEYS.PROGRESS, Object.fromEntries(entries.slice(0, 500)));
    return;
  }
  safeWrite(KEYS.PROGRESS, map);
}

export interface LibraryBackupPayload {
  version: 1;
  exportedAt: string;
  continueWatching: ContinueWatchingItem[];
  bookmarks: BookmarkItem[];
  watchedEpisodes: Record<number, number[]>;
  episodeProgress: Record<string, EpisodeProgressRecord>;
  prefs: PlayerPreferences;
}

export function exportAllLibraryData(): LibraryBackupPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    continueWatching: loadContinueWatching(),
    bookmarks: loadBookmarks(),
    watchedEpisodes: loadWatchedEpisodes(),
    episodeProgress: loadEpisodeProgress(),
    prefs: loadPlayerPrefs(),
  };
}

export function importAllLibraryData(
  raw: unknown
): LibraryBackupPayload | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Partial<LibraryBackupPayload>;

  const nextContinue = Array.isArray(obj.continueWatching)
    ? obj.continueWatching
    : loadContinueWatching();
  const nextBookmarks = Array.isArray(obj.bookmarks)
    ? obj.bookmarks
    : loadBookmarks();
  const nextWatched =
    obj.watchedEpisodes && typeof obj.watchedEpisodes === "object"
      ? obj.watchedEpisodes
      : loadWatchedEpisodes();
  const nextProgress =
    obj.episodeProgress && typeof obj.episodeProgress === "object"
      ? obj.episodeProgress
      : loadEpisodeProgress();
  const nextPrefs: PlayerPreferences =
    obj.prefs && typeof obj.prefs === "object"
      ? { ...DEFAULT_PLAYER_PREFS, ...obj.prefs }
      : loadPlayerPrefs();

  saveContinueWatching(nextContinue);
  saveBookmarks(nextBookmarks);
  saveWatchedEpisodes(nextWatched);
  saveEpisodeProgress(nextProgress);
  savePlayerPrefs(nextPrefs);

  return {
    version: 1,
    exportedAt:
      typeof obj.exportedAt === "string"
        ? obj.exportedAt
        : new Date().toISOString(),
    continueWatching: nextContinue,
    bookmarks: nextBookmarks,
    watchedEpisodes: nextWatched,
    episodeProgress: nextProgress,
    prefs: nextPrefs,
  };
}
