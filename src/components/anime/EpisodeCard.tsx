"use client";

import React from "react";
import Link from "next/link";
import { Captions, Play } from "lucide-react";
import { formatAirDate } from "@/lib/utils";
import type { EpisodeMeta } from "@/types/anime";

interface EpisodeCardProps {
  animeId: number;
  episode: number;
  active?: boolean;
  watched?: boolean;
  epMeta?: EpisodeMeta;
  streamTitle?: string | null;
  streamThumbnail?: string | null;
  fallbackImage: string;
  progressPct?: number;
  hideSpoilers?: boolean;
  compact?: boolean;
}

export function EpisodeCard({
  animeId,
  episode,
  active = false,
  watched = false,
  epMeta,
  streamTitle,
  streamThumbnail,
  fallbackImage,
  progressPct,
  hideSpoilers = false,
  compact = false,
}: EpisodeCardProps) {
  const title =
    epMeta?.title ||
    streamTitle?.replace(/^Episode\s*\d+\s*[-:]?\s*/i, "") ||
    `Episode ${episode}`;
  const clampedProgress =
    typeof progressPct === "number" && progressPct > 1
      ? Math.min(100, Math.round(progressPct))
      : 0;

  if (compact) {
    return (
      <Link
        href={`/watch/${animeId}/${episode}`}
        prefetch={false}
        className={`group relative overflow-hidden rounded-2xl p-3 border transition-all flex flex-col justify-between gap-1.5 ${
          active
            ? "bg-gradient-to-r from-[#ff6b9d]/30 to-[#a78bfa]/25 border-[#ff6b9d]/60 text-white"
            : watched
            ? "bg-[#ff6b9d]/12 border-[#ff6b9d]/35 text-white"
            : "bg-white/[0.04] border-white/[0.08] text-slate-200 hover:border-[#ff6b9d]/50 hover:bg-white/[0.08]"
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1 min-w-0">
            <span className="font-display text-sm font-bold">EP {episode}</span>
            {epMeta?.isFiller && (
              <span className="px-1 py-0.5 rounded bg-amber-500/20 text-[9px] font-semibold uppercase text-amber-300">
                Filler
              </span>
            )}
          </div>
          <Play
            className={`h-3.5 w-3.5 text-[#ff6b9d] shrink-0 ${
              active ? "opacity-100 fill-[#ff6b9d]" : "opacity-70 group-hover:opacity-100"
            }`}
          />
        </div>
        {title !== `Episode ${episode}` && (
          <p className="text-[11px] text-slate-400 line-clamp-1">{title}</p>
        )}
        {watched && (
          <span className="text-[10px] font-medium text-[#ff6b9d]">Watched</span>
        )}
        {clampedProgress > 0 && (
          <span className="absolute inset-x-0 bottom-0 h-1 bg-white/10">
            <span
              className="block h-full bg-gradient-to-r from-[#ff6b9d] to-[#a78bfa]"
              style={{ width: `${clampedProgress}%` }}
            />
          </span>
        )}
      </Link>
    );
  }

  const thumb = epMeta?.image || streamThumbnail || fallbackImage;
  const overview = epMeta?.overview;
  const airDateLabel = formatAirDate(epMeta?.airDate);
  const blurSpoiler = hideSpoilers && !active && !watched;

  return (
    <Link
      href={`/watch/${animeId}/${episode}`}
      prefetch={false}
      className={`group flex gap-3 p-2 rounded-2xl border transition-all ${
        active
          ? "bg-gradient-to-r from-[#ff6b9d]/20 to-[#a78bfa]/15 border-[#ff6b9d]/55 text-white shadow-lg shadow-[#ff6b9d]/10"
          : watched
          ? "bg-white/[0.03] border-white/[0.07] text-slate-300 hover:bg-white/[0.07] hover:border-[#ff6b9d]/40"
          : "bg-white/[0.04] border-white/[0.08] text-slate-200 hover:border-[#ff6b9d]/45 hover:bg-white/[0.08]"
      }`}
    >
      {/* Thumbnail with EP badge & Play overlay */}
      <div className="keep-dark relative w-[124px] sm:w-[140px] aspect-video shrink-0 rounded-xl overflow-hidden bg-slate-900">
        <img
          src={thumb}
          alt={`Episode ${episode}: ${title}`}
          loading="lazy"
          className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${
            blurSpoiler ? "blur-md scale-110" : ""
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
        <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-black/80 backdrop-blur-sm text-[10px] font-bold tracking-wide text-white">
          EP {episode}
        </span>
        <span
          className={`absolute inset-0 flex items-center justify-center bg-black/30 transition-opacity ${
            active ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          }`}
        >
          <Play className="h-6 w-6 text-white fill-white drop-shadow-md" />
        </span>
        {clampedProgress > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-black/60">
            <div
              className="h-full bg-gradient-to-r from-[#ff6b9d] to-[#a78bfa]"
              style={{ width: `${clampedProgress}%` }}
            />
          </div>
        )}
      </div>

      {/* Title, Overview, CC & Air Date */}
      <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
        <div className="space-y-1">
          <p
            className={`text-xs sm:text-[13px] font-bold line-clamp-1 ${
              active
                ? "text-white"
                : "text-white group-hover:text-[#ff6b9d] transition-colors"
            }`}
          >
            {title}
          </p>
          {overview ? (
            <p
              className={`text-[11px] text-slate-400 line-clamp-2 sm:line-clamp-3 leading-snug ${
                blurSpoiler ? "blur-xs select-none" : ""
              }`}
            >
              {overview}
            </p>
          ) : (
            <p className="text-[11px] text-slate-400">
              Watch Episode {episode} in HD
            </p>
          )}
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Captions className="h-3.5 w-3.5" />
            {watched && (
              <span className="text-[#ff6b9d] font-semibold">Watched</span>
            )}
            {epMeta?.isFiller && (
              <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/30 text-[9px] font-semibold uppercase text-amber-300">
                Filler
              </span>
            )}
            {epMeta?.isRecap && (
              <span className="px-1.5 py-0.5 rounded bg-violet-500/15 border border-violet-400/30 text-[9px] font-semibold uppercase text-violet-300">
                Recap
              </span>
            )}
          </span>
          {airDateLabel && <span>{airDateLabel}</span>}
        </div>
      </div>
    </Link>
  );
}
