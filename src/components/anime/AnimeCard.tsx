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
}

export function AnimeCard({ anime, index = 0, badgeText }: AnimeCardProps) {
  const { isBookmarked, toggleBookmark } = useLibrary();
  const bookmarked = isBookmarked(anime.id);
  const title = getDisplayTitle(anime.title);
  const cover = getBestCover(anime);

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.35,
        delay: Math.min(index * 0.035, 0.25),
        ease: [0.22, 1, 0.36, 1],
      }}
      className="group relative h-full flex flex-col rounded-2xl glass-card overflow-hidden hover:-translate-y-1.5"
    >
      <div className="keep-dark relative aspect-[3/4.3] w-full overflow-hidden bg-slate-900/70">
        <Link href={`/anime/${anime.id}`} prefetch={false} className="block w-full h-full">
          <img
            src={cover}
            alt={title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        </Link>

        {/* Top gradient & badges */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/75 via-black/30 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#07070d] via-[#07070d]/50 to-transparent" />

        {/* Score / Status pills */}
        <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between gap-1.5 pointer-events-none">
          <span className="px-2 py-0.5 rounded-lg bg-black/55 backdrop-blur-md border border-white/10 text-[11px] font-medium text-slate-100">
            {badgeText || formatFormat(anime.format)}
          </span>
          {anime.averageScore ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-black/55 backdrop-blur-md border border-[#ff6b9d]/30 text-[11px] font-semibold text-[#ff6b9d]">
              <Star className="h-3 w-3 fill-[#ff6b9d]" />
              {(anime.averageScore / 10).toFixed(1)}
            </span>
          ) : null}
        </div>

        {/* Interactive Overlay Actions (revealed on hover, focus-within, or touch devices) */}
        <div className="card-reveal-actions absolute bottom-2.5 inset-x-2.5 flex items-center justify-between gap-2">
          <Link
            href={`/watch/${anime.id}/1`}
            prefetch={false}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl sakura-gradient-btn text-xs font-semibold text-white"
          >
            <Play className="h-3.5 w-3.5 fill-white" />
            Watch
          </Link>
          <button
            type="button"
            onClick={() => toggleBookmark(anime)}
            aria-label={bookmarked ? `Remove ${title} from list` : `Bookmark ${title}`}
            className={`p-2 rounded-xl backdrop-blur-md border transition-colors cursor-pointer ${
              bookmarked
                ? "bg-[#ff6b9d]/25 border-[#ff6b9d]/60 text-[#ff6b9d]"
                : "bg-black/60 border-white/15 text-white hover:border-[#ff6b9d]/50"
            }`}
          >
            {bookmarked ? (
              <Check className="h-4 w-4" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      <Link href={`/anime/${anime.id}`} prefetch={false} className="p-3 flex-1 flex flex-col justify-between gap-1.5">
        <h3 className="font-display text-sm font-semibold text-white line-clamp-2 leading-snug min-h-[2.45rem] group-hover:text-[#ff6b9d] transition-colors">
          {title}
        </h3>
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>
            {anime.episodes ? `${anime.episodes} Eps` : anime.status === "RELEASING" ? "Airing" : "TBA"}
          </span>
          <span>{anime.seasonYear || ""}</span>
        </div>
      </Link>
    </motion.article>
  );
}
