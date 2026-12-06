import type {
  BookmarkItem,
  ContinueWatchingItem,
  PlayerPreferences,
} from "@/types/anime";

const KEYS = {
  CONTINUE: "sakura_box_continue_watching_v1",
  BOOKMARKS: "sakura_box_bookmarks_v1",
  WATCHED: "sakura_box_watched_episodes_v1",
  PREFS: "sakura_box_player_prefs_v1",
};

export const DEFAULT_PLAYER_PREFS: PlayerPreferences = {
  audio: "sub",
  provider: "",
  autoPlay: true,
  autoNext: true,
  autoSkipIntro: false,
  ambientMode: true,
  subtitleSize: "md",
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
