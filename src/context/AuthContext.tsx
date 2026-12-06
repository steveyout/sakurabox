"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type {
  AniListMediaListEntry,
  AniListViewer,
  MediaListStatus,
} from "@/types/anime";

interface AuthContextValue {
  configured: boolean;
  authenticated: boolean;
  loading: boolean;
  user: AniListViewer | null;
  entries: AniListMediaListEntry[];
  refresh: () => Promise<void>;
  login: () => void;
  logout: () => Promise<void>;
  getEntryForMedia: (mediaId: number) => AniListMediaListEntry | undefined;
  syncMediaEntry: (params: {
    mediaId: number;
    status?: MediaListStatus;
    progress?: number;
    score?: number;
  }) => Promise<boolean>;
  deleteMediaEntry: (entryId: number) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [configured, setConfigured] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<AniListViewer | null>(null);
  const [entries, setEntries] = useState<AniListMediaListEntry[]>([]);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/anilist/me", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setConfigured(Boolean(data.configured));
      setAuthenticated(Boolean(data.authenticated));
      setUser(data.user || null);
      setEntries(Array.isArray(data.entries) ? data.entries : []);
    } catch {
      // Ignore network hiccup
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/anilist/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setConfigured(Boolean(data.configured));
        setAuthenticated(Boolean(data.authenticated));
        setUser(data.user || null);
        setEntries(Array.isArray(data.entries) ? data.entries : []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(() => {
    window.location.href = "/api/auth/anilist/login";
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/anilist/logout", { method: "POST" });
    setAuthenticated(false);
    setUser(null);
    setEntries([]);
  }, []);

  const getEntryForMedia = useCallback(
    (mediaId: number) => entries.find((e) => e.mediaId === mediaId),
    [entries]
  );

  const syncMediaEntry = useCallback(
    async (params: {
      mediaId: number;
      status?: MediaListStatus;
      progress?: number;
      score?: number;
    }) => {
      if (!authenticated) return false;
      try {
        const res = await fetch("/api/auth/anilist/me", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(params),
        });
        if (!res.ok) return false;
        await refresh();
        return true;
      } catch {
        return false;
      }
    },
    [authenticated, refresh]
  );

  const deleteMediaEntry = useCallback(
    async (entryId: number) => {
      if (!authenticated) return false;
      try {
        const res = await fetch("/api/auth/anilist/me", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "delete", entryId }),
        });
        if (!res.ok) return false;
        await refresh();
        return true;
      } catch {
        return false;
      }
    },
    [authenticated, refresh]
  );

  return (
    <AuthContext.Provider
      value={{
        configured,
        authenticated,
        loading,
        user,
        entries,
        refresh,
        login,
        logout,
        getEntryForMedia,
        syncMediaEntry,
        deleteMediaEntry,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
