"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import {
  Bookmark,
  Clock,
  Download,
  LogIn,
  Play,
  RefreshCw,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLibrary } from "@/context/LibraryContext";
import { formatTimeSeconds, getBestCover, getDisplayTitle } from "@/lib/utils";

type TabId = "continue" | "bookmarks" | "anilist";

export function WatchlistClient() {
  const searchParams = useSearchParams();
  const authStatus = searchParams.get("auth");
  const authReason = searchParams.get("reason");

  const { configured, authenticated, user, entries, login, logout, refresh } =
    useAuth();
  const {
    continueWatching,
    bookmarks,
    removeContinueWatching,
    clearHistory,
    removeBookmark,
    exportLibrary,
    importLibrary,
  } = useLibrary();

  const [tab, setTab] = useState<TabId>("continue");
  const [anilistFilter, setAnilistFilter] = useState<string>("ALL");
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const handleExportBackup = () => {
    const payload = exportLibrary();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sakurabox-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice("Exported your library & watch progress backup.");
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const ok = importLibrary(parsed);
      setBackupNotice(
        ok ? "Backup restored successfully!" : "Invalid backup file format."
      );
    } catch {
      setBackupNotice("Unable to read backup file.");
    }
  };

  const filteredAniList = entries.filter(
    (e) => anilistFilter === "ALL" || e.status === anilistFilter
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-24 sm:pt-28 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-white">
            My List &amp; History
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Local resume history, saved bookmarks, and AniList account sync
          </p>
        </div>

        {authenticated && user ? (
          <div className="glass-panel rounded-2xl px-4 py-2.5 flex items-center gap-3">
            {user.avatar?.medium && (
              <img
                src={user.avatar.medium}
                alt={user.name}
                className="h-8 w-8 rounded-xl object-cover"
              />
            )}
            <div className="text-xs">
              <p className="font-semibold text-white">{user.name}</p>
              <p className="text-emerald-400">Connected to AniList</p>
            </div>
            <button
              type="button"
              onClick={() => void refresh()}
              aria-label="Refresh AniList lists"
              className="p-1.5 rounded-xl glass-pill text-slate-300 hover:text-white cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="px-2.5 py-1 rounded-xl bg-rose-500/15 border border-rose-400/30 text-xs text-rose-200 hover:bg-rose-500/25 cursor-pointer"
            >
              Logout
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={login}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl sakura-gradient-btn text-xs sm:text-sm font-semibold text-white cursor-pointer self-start"
          >
            <LogIn className="h-4 w-4" />
            Connect AniList Account
          </button>
        )}
      </div>

      {/* OAuth Notice Banner */}
      {authStatus === "not_configured" && (
        <div className="glass-panel rounded-2xl p-4 border-amber-400/35 bg-amber-500/10 text-xs sm:text-sm text-amber-200">
          AniList OAuth is not configured yet in <code className="font-mono">.env.local</code>. Add{" "}
          <code className="font-mono">ANILIST_CLIENT_ID</code> and{" "}
          <code className="font-mono">ANILIST_CLIENT_SECRET</code> from{" "}
          <span className="underline">anilist.co/settings/developer</span> (redirect URI:{" "}
          <code className="font-mono">/api/auth/anilist/callback</code>) to enable cloud sync. Local bookmarks and history still work automatically!
        </div>
      )}

      {authStatus === "success" && (
        <div className="glass-panel rounded-2xl p-4 border-emerald-400/35 bg-emerald-500/10 text-xs sm:text-sm text-emerald-200">
          Successfully signed in with AniList! Your lists are synced.
        </div>
      )}

      {(authStatus === "token_failed" ||
        authStatus === "invalid_state" ||
        authStatus === "error") && (
        <div className="glass-panel rounded-2xl p-4 border-rose-400/35 bg-rose-500/10 text-xs sm:text-sm text-rose-200 space-y-1">
          <p className="font-semibold">
            AniList login failed ({authStatus.replace("_", " ")}).
          </p>
          {authReason && (
            <p className="text-xs text-rose-300/90">Reason: {authReason}</p>
          )}
          <p className="text-xs text-rose-200/80">
            Double-check <code className="font-mono">ANILIST_CLIENT_SECRET</code> in{" "}
            <code className="font-mono">.env.local</code> and ensure the AniList Redirect URL is set to{" "}
            <code className="font-mono">http://localhost:3000/api/auth/anilist/callback</code>.
          </p>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap sm:inline-flex max-w-full rounded-2xl bg-white/[0.04] p-1 border border-white/10 gap-1">
          {[
            { id: "continue" as const, label: `Continue Watching (${continueWatching.length})`, icon: Clock },
            { id: "bookmarks" as const, label: `Bookmarks (${bookmarks.length})`, icon: Bookmark },
            { id: "anilist" as const, label: `AniList (${entries.length})`, icon: Star },
          ].map((t) => {
            const active = tab === t.id;
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`relative inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  active ? "text-white" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="watchlist-tab-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#ff6b9d]/25 to-[#a78bfa]/25 border border-[#ff6b9d]/40"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4 text-[#ff6b9d]" />
                <span className="relative z-10">{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl glass-pill text-xs font-medium text-slate-200 hover:text-white cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#ff6b9d]" />
            Export Backup
          </button>
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl glass-pill text-xs font-medium text-slate-200 hover:text-white cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-[#a78bfa]" />
            Import Backup
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json"
            onChange={(e) => void handleImportBackup(e)}
            className="sr-only"
            aria-label="Import SakuraBox JSON backup"
          />

          {tab === "continue" && continueWatching.length > 0 && (
            <button
              type="button"
              onClick={clearHistory}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-pill text-xs text-rose-300 hover:bg-rose-500/15 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear History
            </button>
          )}
        </div>
      </div>

      {backupNotice && (
        <div className="glass-panel rounded-2xl px-4 py-2.5 border-[#ff6b9d]/30 text-xs text-slate-200 flex items-center justify-between gap-2">
          <span>{backupNotice}</span>
          <button
            type="button"
            onClick={() => setBackupNotice(null)}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Continue Watching Tab */}
      {tab === "continue" && (
        <>
          {continueWatching.length === 0 ? (
            <div className="glass-panel rounded-3xl p-12 text-center space-y-3">
              <p className="text-base font-medium text-white">No watch history yet.</p>
              <p className="text-sm text-slate-400">
                Start streaming any episode and your progress will be saved here automatically.
              </p>
              <Link
                href="/browse"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl sakura-gradient-btn text-sm font-semibold text-white"
              >
                Browse Anime
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {continueWatching.map((item) => {
                const pct =
                  item.duration > 0
                    ? Math.min(100, Math.max(4, Math.round((item.timestamp / item.duration) * 100)))
                    : 15;
                return (
                  <div
                    key={item.anilistId}
                    className="glass-card rounded-2xl overflow-hidden flex flex-col"
                  >
                    <Link
                      href={`/watch/${item.anilistId}/${item.episode}`}
                      prefetch={false}
                      className="relative aspect-video bg-slate-900 group"
                    >
                      <img
                        src={item.bannerImage || item.coverImage}
                        alt={item.title}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#07070d] via-black/30 to-transparent" />
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-black/70 text-xs font-medium text-white">
                        Ep {item.episode} • {item.audio.toUpperCase()}
                      </span>
                      <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
                        <div
                          className="h-full bg-gradient-to-r from-[#ff6b9d] to-[#a78bfa]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </Link>

                    <div className="p-3.5 flex items-center justify-between gap-2">
                      <Link
                        href={`/watch/${item.anilistId}/${item.episode}`}
                        prefetch={false}
                        className="min-w-0 flex-1"
                      >
                        <p className="font-display text-sm font-bold text-white truncate hover:text-[#ff6b9d]">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-400">
                          {item.duration > 0
                            ? `${formatTimeSeconds(item.timestamp)} / ${formatTimeSeconds(item.duration)}`
                            : `Episode ${item.episode}`}
                        </p>
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeContinueWatching(item.anilistId)}
                        aria-label={`Remove ${item.title}`}
                        className="p-2 rounded-xl glass-pill text-slate-400 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Local Bookmarks Tab */}
      {tab === "bookmarks" && (
        <>
          {bookmarks.length === 0 ? (
            <div className="glass-panel rounded-3xl p-12 text-center space-y-3">
              <p className="text-base font-medium text-white">Your local watchlist is empty.</p>
              <p className="text-sm text-slate-400">
                Click the bookmark icon on any anime card or details page to save it here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {bookmarks.map((bm) => (
                <div
                  key={bm.anilistId}
                  className="glass-card rounded-2xl overflow-hidden flex flex-col group"
                >
                  <Link
                    href={`/anime/${bm.anilistId}`}
                    prefetch={false}
                    className="relative aspect-[3/4.3] bg-slate-900"
                  >
                    <img
                      src={bm.coverImage}
                      alt={bm.title}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-lg bg-black/70 text-[10px] font-semibold text-[#ff6b9d]">
                      {bm.status}
                    </span>
                  </Link>
                  <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                    <Link
                      href={`/anime/${bm.anilistId}`}
                      prefetch={false}
                      className="font-display text-xs sm:text-sm font-semibold text-white line-clamp-2 hover:text-[#ff6b9d]"
                    >
                      {bm.title}
                    </Link>
                    <div className="flex items-center justify-between gap-1">
                      <Link
                        href={`/watch/${bm.anilistId}/1`}
                        prefetch={false}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl sakura-gradient-btn text-[11px] font-semibold text-white"
                      >
                        <Play className="h-3 w-3 fill-white" />
                        Watch
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeBookmark(bm.anilistId)}
                        aria-label={`Remove ${bm.title}`}
                        className="p-1.5 rounded-xl glass-pill text-slate-400 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* AniList Synced Lists Tab */}
      {tab === "anilist" && (
        <>
          {!authenticated ? (
            <div className="glass-panel rounded-3xl p-10 text-center space-y-4">
              <p className="text-base font-semibold text-white">
                Sign in with AniList to view &amp; sync your cloud lists
              </p>
              <p className="text-sm text-slate-400 max-w-md mx-auto">
                {configured
                  ? "Your AniList Watching, Planning, Completed, and Paused lists will sync automatically when you watch episodes."
                  : "Set ANILIST_CLIENT_ID and ANILIST_CLIENT_SECRET in .env.local to connect your AniList account."}
              </p>
              <button
                type="button"
                onClick={login}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl sakura-gradient-btn text-sm font-semibold text-white cursor-pointer"
              >
                <LogIn className="h-4 w-4" />
                Login with AniList
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {["ALL", "CURRENT", "PLANNING", "COMPLETED", "PAUSED", "DROPPED"].map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setAnilistFilter(st)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer ${
                        anilistFilter === st
                          ? "bg-[#ff6b9d]/25 border border-[#ff6b9d]/50 text-white"
                          : "glass-pill text-slate-300 hover:text-white"
                      }`}
                    >
                      {st === "CURRENT" ? "WATCHING" : st}
                    </button>
                  )
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {filteredAniList.map((entry) => {
                  const title = getDisplayTitle(entry.media.title);
                  const nextEp = Math.max(1, entry.progress + 1);
                  return (
                    <div
                      key={entry.id}
                      className="glass-card rounded-2xl overflow-hidden flex flex-col group"
                    >
                      <Link
                        href={`/anime/${entry.mediaId}`}
                        prefetch={false}
                        className="relative aspect-[3/4.3] bg-slate-900"
                      >
                        <img
                          src={getBestCover(entry.media)}
                          alt={title}
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-lg bg-black/70 text-[10px] font-semibold text-[#a78bfa]">
                          {entry.progress} / {entry.media.episodes || "?"}
                        </span>
                      </Link>
                      <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                        <Link
                          href={`/anime/${entry.mediaId}`}
                          prefetch={false}
                          className="font-display text-xs sm:text-sm font-semibold text-white line-clamp-2 hover:text-[#ff6b9d]"
                        >
                          {title}
                        </Link>
                        <Link
                          href={`/watch/${entry.mediaId}/${nextEp}`}
                          prefetch={false}
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl sakura-gradient-btn text-[11px] font-semibold text-white"
                        >
                          <Play className="h-3 w-3 fill-white" />
                          Ep {nextEp}
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
