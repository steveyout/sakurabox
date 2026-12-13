"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight, Play, X } from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { formatTimeSeconds } from "@/lib/utils";

export function ContinueWatchingRail() {
  const { hydrated, continueWatching, removeContinueWatching } = useLibrary();

  if (!hydrated || continueWatching.length === 0) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/watchlist"
          className="inline-flex items-center gap-1.5 group/heading"
        >
          <h2 className="font-display text-lg md:text-[22px] font-semibold tracking-tight text-white">
            Continue Watching
          </h2>
          <ChevronRight className="h-5 w-5 text-white/55 group-hover/heading:text-white group-hover/heading:translate-x-0.5 transition-all" />
        </Link>
      </div>

      <div className="carousel-track gap-3">
        {continueWatching.slice(0, 12).map((item) => {
          const pct =
            item.duration > 0
              ? Math.min(100, Math.max(4, Math.round((item.timestamp / item.duration) * 100)))
              : 15;

          return (
            <div
              key={`${item.anilistId}-${item.episode}`}
              className="group relative w-[240px] sm:w-[275px] shrink-0"
            >
              <Link
                href={`/watch/${item.anilistId}/${item.episode}`}
                prefetch={false}
                className="keep-dark block relative aspect-video w-full rounded-xl overflow-hidden bg-white/[0.04] ring-1 ring-white/10 shadow-xl shadow-black/40 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:ring-white/30"
              >
                <img
                  src={item.bannerImage || item.coverImage}
                  alt={item.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />

                <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity">
                  <span className="h-11 w-11 rounded-full bg-white text-[#09090d] flex items-center justify-center shadow-xl">
                    <Play className="h-5 w-5 fill-[#09090d] ml-0.5" />
                  </span>
                </span>

                {/* Crisp White Progress Bar */}
                <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
                  <div
                    className="h-full bg-white"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </Link>

              <button
                type="button"
                onClick={() => removeContinueWatching(item.anilistId)}
                aria-label={`Remove ${item.title} from Continue Watching`}
                className="card-reveal-actions absolute top-2 right-2 p-1.5 rounded-full bg-black/70 border border-white/15 text-white/80 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>

              <div className="pt-2">
                <Link
                  href={`/watch/${item.anilistId}/${item.episode}`}
                  prefetch={false}
                  className="block"
                >
                  <p className="text-sm font-semibold text-white truncate group-hover:text-white/80 transition-colors">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-400">
                    Ep {item.episode} • {item.audio.toUpperCase()}
                    {item.duration > 0
                      ? ` · ${formatTimeSeconds(item.timestamp)} / ${formatTimeSeconds(item.duration)}`
                      : ""}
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
