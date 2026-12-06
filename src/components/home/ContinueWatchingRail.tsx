"use client";

import React from "react";
import Link from "next/link";
import { Play, X } from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { formatTimeSeconds } from "@/lib/utils";

export function ContinueWatchingRail() {
  const { hydrated, continueWatching, removeContinueWatching } = useLibrary();

  if (!hydrated || continueWatching.length === 0) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
          <span className="h-5 w-1 rounded-full bg-gradient-to-b from-[#ff6b9d] to-[#a78bfa]" />
          Continue Watching
        </h2>
        <Link
          href="/watchlist"
          className="text-xs sm:text-sm font-medium text-[#ff6b9d] hover:text-pink-300 transition-colors"
        >
          Manage history
        </Link>
      </div>

      <div className="carousel-track">
        {continueWatching.slice(0, 12).map((item) => {
          const pct =
            item.duration > 0
              ? Math.min(100, Math.max(4, Math.round((item.timestamp / item.duration) * 100)))
              : 15;

          return (
            <div
              key={`${item.anilistId}-${item.episode}`}
              className="group relative w-[250px] sm:w-[280px] shrink-0 rounded-2xl glass-card overflow-hidden"
            >
              <Link
                href={`/watch/${item.anilistId}/${item.episode}`}
                prefetch={false}
                className="keep-dark block relative aspect-video w-full overflow-hidden bg-slate-900"
              >
                <img
                  src={item.bannerImage || item.coverImage}
                  alt={item.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07070d] via-black/30 to-transparent" />

                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-black/65 backdrop-blur-md border border-white/10 text-[11px] font-medium text-white">
                  Ep {item.episode} • {item.audio.toUpperCase()}
                </span>

                <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity">
                  <span className="h-11 w-11 rounded-full sakura-gradient-btn flex items-center justify-center text-white shadow-xl">
                    <Play className="h-5 w-5 fill-white ml-0.5" />
                  </span>
                </span>

                {/* Progress bar */}
                <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
                  <div
                    className="h-full bg-gradient-to-r from-[#ff6b9d] to-[#a78bfa]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </Link>

              <button
                type="button"
                onClick={() => removeContinueWatching(item.anilistId)}
                aria-label={`Remove ${item.title} from Continue Watching`}
                className="card-reveal-actions absolute top-2 right-2 p-1.5 rounded-lg bg-black/70 border border-white/15 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>

              <div className="p-3 flex items-center justify-between gap-2">
                <Link
                  href={`/watch/${item.anilistId}/${item.episode}`}
                  prefetch={false}
                  className="min-w-0 flex-1"
                >
                  <p className="text-sm font-semibold text-white truncate group-hover:text-[#ff6b9d] transition-colors">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-400">
                    {item.duration > 0
                      ? `${formatTimeSeconds(item.timestamp)} / ${formatTimeSeconds(item.duration)}`
                      : `Resume Episode ${item.episode}`}
                  </p>
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
