"use client";

import React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Bookmark, Check, Play, Star } from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { formatFormat, getBestCover, getDisplayTitle } from "@/lib/utils";
import type { AnimeSummary } from "@/types/anime";

interface AnimeCardProps {
  anime: AnimeSummary;
  index?: number;
  badgeText?: string;
  variant?: "poster" | "grid";
}

export function AnimeCard({
  anime,
  index = 0,
  badgeText,
  variant = "poster",
}: AnimeCardProps) {
  const { isBookmarked, toggleBookmark } = useLibrary();
  const bookmarked = isBookmarked(anime.id);
  const title = getDisplayTitle(anime.title);
  const cover = getBestCover(anime);
  const score = anime.averageScore ? (anime.averageScore / 10).toFixed(1) : null;

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.3,
        delay: Math.min(index * 0.03, 0.2),
        ease: [0.22, 1, 0.36, 1],
      }}
      className="group relative h-full flex flex-col"
    >
      {/* Clean BoredFlix 2:3 Poster Frame (Zero rest clutter in rails) */}
      <div className="keep-dark relative aspect-[2/3] w-full rounded-xl overflow-hidden bg-white/[0.04] ring-1 ring-white/10 shadow-xl shadow-black/40 transition-all duration-300 ease-out group-hover:-translate-y-1 group-hover:scale-[1.03] group-hover:ring-white/30">
        <Link href={`/anime/${anime.id}`} prefetch={false} className="block w-full h-full">
          <img
            src={cover}
            alt={title}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </Link>

        {/* Top-right quick bookmark revealed on hover/touch */}
        <button
          type="button"
          onClick={() => toggleBookmark(anime)}
          aria-label={bookmarked ? `Remove ${title} from list` : `Bookmark ${title}`}
          className={`card-reveal-actions absolute top-2 right-2 z-20 h-8 w-8 rounded-full flex items-center justify-center backdrop-blur-md border transition-colors cursor-pointer ${
            bookmarked
              ? "bg-white text-[#09090d] border-white"
              : "bg-black/60 text-white border-white/15 hover:bg-black/80"
          }`}
        >
          {bookmarked ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <Bookmark className="h-3.5 w-3.5" />
          )}
        </button>

        {/* Hover Overlay: Dark scrim + Play button + Title + Year ★ Rating */}
        <div className="card-reveal-actions pointer-events-none absolute inset-0 z-10 flex flex-col justify-between bg-gradient-to-t from-black/95 via-black/45 to-black/15 p-3">
          <div />

          <div className="flex justify-center">
            <Link
              href={`/watch/${anime.id}/1`}
              prefetch={false}
              aria-label={`Play ${title}`}
              className="pointer-events-auto h-11 w-11 rounded-full bg-white text-[#09090d] flex items-center justify-center shadow-[0_8px_24px_rgba(255,255,255,0.28)] hover:scale-105 transition-transform"
            >
              <Play className="h-5 w-5 fill-[#09090d] ml-0.5" />
            </Link>
          </div>

          <Link
            href={`/anime/${anime.id}`}
            prefetch={false}
            className="pointer-events-auto space-y-0.5"
          >
            <h3 className="font-display text-xs sm:text-sm font-bold text-white line-clamp-2 leading-snug">
              {title}
            </h3>
            <div className="flex items-center gap-2 text-[11px] font-medium text-white/75">
              <span>{anime.seasonYear || badgeText || formatFormat(anime.format)}</span>
              {score && (
                <span className="inline-flex items-center gap-0.5 text-white">
                  <Star className="h-3 w-3 fill-[#facc15] text-[#facc15]" />
                  {score}
                </span>
              )}
            </div>
          </Link>
        </div>
      </div>

      {/* Browse Grid Footer Metadata */}
      {variant === "grid" && (
        <Link
          href={`/anime/${anime.id}`}
          prefetch={false}
          className="pt-2.5 flex-1 flex flex-col justify-between gap-1"
        >
          <h3 className="font-display text-xs sm:text-sm font-semibold text-white line-clamp-2 min-h-[2.35rem] leading-snug group-hover:text-white/80 transition-colors">
            {title}
          </h3>
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>{anime.seasonYear || formatFormat(anime.format)}</span>
            {score && (
              <span className="inline-flex items-center gap-1 text-white/80 font-medium">
                <Star className="h-3 w-3 fill-[#facc15] text-[#facc15]" />
                {score}
              </span>
            )}
          </div>
        </Link>
      )}
    </motion.article>
  );
}
