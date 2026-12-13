"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  Calendar,
  Check,
  Film,
  Info,
  Play,
  Plus,
  Star,
  Tag,
} from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { TrailerModal } from "@/components/anime/TrailerModal";
import {
  formatFormat,
  getBestCover,
  getDisplayTitle,
  stripHtml,
} from "@/lib/utils";
import type { AnimeSummary } from "@/types/anime";

interface HeroCarouselProps {
  items: AnimeSummary[];
}

export function HeroCarousel({ items }: HeroCarouselProps) {
  const slides = useMemo(() => {
    const withBanner = items.filter((item) => Boolean(item.bannerImage));
    const withoutBanner = items.filter((item) => !item.bannerImage);
    return [...withBanner, ...withoutBanner].slice(0, 8);
  }, [items]);

  const [index, setIndex] = useState(0);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const { isBookmarked, toggleBookmark } = useLibrary();

  useEffect(() => {
    if (trailerOpen || slides.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [trailerOpen, slides.length]);

  if (slides.length === 0) return null;

  const current = slides[index] || slides[0];
  const title = getDisplayTitle(current.title);
  const synopsis = stripHtml(current.description);
  const cover = getBestCover(current);
  const hasWideBanner = Boolean(current.bannerImage);
  const backdrop = current.bannerImage || cover;
  const bookmarked = isBookmarked(current.id);
  const primaryGenre = current.genres?.[0];

  return (
    <section
      aria-label="Featured Trending Anime"
      className="relative isolate w-full h-[80vh] min-h-[540px] max-h-[860px] flex items-end overflow-hidden bg-[var(--hero-bg)]"
    >
      {/* Right-Weighted Full-Bleed Backdrop with BoredFlix Vignette Mask */}
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, scale: 1.03 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 z-0 pointer-events-none"
        >
          <div className="h-full w-full md:w-[82%] md:ml-auto bf-hero-mask">
            <img
              src={backdrop}
              alt={title}
              className={`h-full w-full object-cover object-[center_22%] ${
                hasWideBanner ? "opacity-95" : "opacity-65 blur-xs scale-105"
              }`}
            />
          </div>
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to right, var(--hero-bg) 0%, var(--hero-fade-mid) 45%, transparent 100%)",
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to top, var(--hero-bg) 0%, var(--hero-fade-mid) 36%, var(--hero-fade-top) 100%)",
            }}
          />
        </motion.div>
      </AnimatePresence>

      {/* Bottom-Left Content + Bottom-Right Dots */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 pb-16 sm:pb-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-[640px] space-y-3.5"
            >
              <h1 className="font-display text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white leading-[1.05]">
                {title}
              </h1>

              {/* BoredFlix inline metadata strip */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm sm:text-[15px] font-semibold text-slate-100">
                {current.averageScore && (
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-4 w-4 fill-[#facc15] text-[#facc15]" />
                    {(current.averageScore / 10).toFixed(1)}
                  </span>
                )}
                {current.seasonYear && (
                  <>
                    <span className="text-slate-400">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-300" />
                      {current.seasonYear}
                    </span>
                  </>
                )}
                {primaryGenre && (
                  <>
                    <span className="text-slate-400">·</span>
                    <span className="inline-flex items-center gap-1 text-slate-100">
                      <Tag className="h-3.5 w-3.5 text-slate-300" />
                      {primaryGenre}
                    </span>
                  </>
                )}
                <span className="text-slate-400">·</span>
                <span className="text-xs font-medium text-slate-300">
                  {formatFormat(current.format)}
                  {current.episodes ? ` · ${current.episodes} Eps` : ""}
                </span>
              </div>

              <p className="text-[13px] sm:text-sm text-slate-300 line-clamp-2 max-w-[520px] leading-relaxed">
                {synopsis ||
                  "Discover and stream this trending anime in high definition on SakuraBox."}
              </p>

              {/* CTA Row: High-contrast Play pill + grouped (+ | i) frosted pill */}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  href={`/watch/${current.id}/1`}
                  prefetch={false}
                  className="inline-flex items-center gap-2 rounded-full bf-pill-active px-7 py-3 text-sm sm:text-base font-semibold hover:opacity-90 active:scale-[0.98] transition-all"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Play
                </Link>

                <div className="inline-flex items-center rounded-full glass-pill overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleBookmark(current)}
                    aria-label={bookmarked ? "Remove from My List" : "Add to My List"}
                    title={bookmarked ? "Saved in My List" : "Add to My List"}
                    className={`h-11 w-13 inline-flex items-center justify-center transition-colors cursor-pointer ${
                      bookmarked
                        ? "text-white bg-[var(--surface-hover)]"
                        : "text-slate-100 hover:bg-[var(--surface-hover)]"
                    }`}
                  >
                    {bookmarked ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Plus className="h-4.5 w-4.5" />
                    )}
                  </button>

                  <span aria-hidden="true" className="h-5 w-px bg-[var(--glass-border)]" />

                  <Link
                    href={`/anime/${current.id}`}
                    prefetch={false}
                    aria-label={`More info about ${title}`}
                    title="Details"
                    className="h-11 w-13 inline-flex items-center justify-center text-slate-100 hover:bg-[var(--surface-hover)] transition-colors"
                  >
                    <Info className="h-4 w-4" />
                  </Link>
                </div>

                {current.trailer?.id && (
                  <button
                    type="button"
                    onClick={() => setTrailerOpen(true)}
                    className="inline-flex items-center gap-2 h-11 px-4 rounded-full glass-pill text-xs sm:text-sm font-medium text-slate-100 hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                  >
                    <Film className="h-4 w-4" />
                    Trailer
                  </button>
                )}
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Bottom-Right Minimal Carousel Dots (Active expands to pill) */}
          <div className="flex items-center gap-1.5 pb-1">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show slide ${i + 1}: ${getDisplayTitle(s.title)}`}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  i === index
                    ? "w-7 bg-[var(--cta-bg)]"
                    : "w-1.5 bg-[var(--hero-dot-inactive)] hover:opacity-80"
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      <TrailerModal
        trailerId={current.trailer?.id || null}
        trailerSite={current.trailer?.site || null}
        title={title}
        open={trailerOpen}
        onClose={() => setTrailerOpen(false)}
      />
    </section>
  );
}
