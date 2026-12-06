"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Film,
  Info,
  Pause,
  Play,
  Star,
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
    return [...withBanner, ...withoutBanner].slice(0, 6);
  }, [items]);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const { isBookmarked, toggleBookmark } = useLibrary();

  useEffect(() => {
    if (paused || trailerOpen || slides.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [paused, trailerOpen, slides.length]);

  if (slides.length === 0) return null;

  const current = slides[index] || slides[0];
  const title = getDisplayTitle(current.title);
  const synopsis = stripHtml(current.description);
  const cover = getBestCover(current);
  const hasWideBanner = Boolean(current.bannerImage);
  const backdrop = current.bannerImage || cover;
  const bookmarked = isBookmarked(current.id);

  const prevSlide = () =>
    setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const nextSlide = () => setIndex((prev) => (prev + 1) % slides.length);

  return (
    <section
      aria-label="Featured Trending Anime"
      className="keep-dark relative isolate w-full min-h-[540px] sm:min-h-[600px] lg:min-h-[650px] flex items-end overflow-hidden"
    >
      {/* Cross-fading Backdrop */}
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 z-0 pointer-events-none"
        >
          <img
            src={backdrop}
            alt={title}
            className={`h-full w-full object-cover object-center ${
              hasWideBanner ? "opacity-90" : "opacity-65 blur-xs scale-105"
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#07070d]/95 via-[#07070d]/60 to-[#07070d]/15" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07070d] via-[#07070d]/35 to-black/25" />
        </motion.div>
      </AnimatePresence>

      {/* Content Container */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 pt-28 pb-10 sm:pb-14">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-2xl space-y-4"
            >
              {/* Meta Pills */}
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                <span className="px-3 py-1 rounded-full bg-[#ff6b9d]/25 border border-[#ff6b9d]/45 text-[#ff6b9d] backdrop-blur-md">
                  #{index + 1} Trending
                </span>
                <span className="px-3 py-1 rounded-full glass-pill text-slate-100">
                  {formatFormat(current.format)}
                </span>
                {current.episodes && (
                  <span className="px-3 py-1 rounded-full glass-pill text-slate-100">
                    {current.episodes} Episodes
                  </span>
                )}
                {current.averageScore && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full glass-pill text-amber-300">
                    <Star className="h-3.5 w-3.5 fill-amber-300" />
                    {(current.averageScore / 10).toFixed(1)}
                  </span>
                )}
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.08] drop-shadow-lg">
                {title}
              </h1>

              {current.genres?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {current.genres.slice(0, 4).map((g) => (
                    <Link
                      key={g}
                      href={`/browse?genre=${encodeURIComponent(g)}`}
                      prefetch={false}
                      className="px-3 py-1 rounded-full bg-white/[0.08] border border-white/15 text-xs text-slate-200 hover:border-[#ff6b9d]/50 hover:text-white transition-colors backdrop-blur-md"
                    >
                      {g}
                    </Link>
                  ))}
                </div>
              )}

              <p className="text-sm sm:text-base text-slate-200/95 line-clamp-3 leading-relaxed">
                {synopsis || "Discover and stream this trending anime in high definition on SakuraBox."}
              </p>

              {/* Action Row */}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  href={`/watch/${current.id}/1`}
                  prefetch={false}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full sakura-gradient-btn text-sm font-semibold text-white"
                >
                  <Play className="h-4 w-4 fill-white" />
                  Watch Now
                </Link>
                <Link
                  href={`/anime/${current.id}`}
                  prefetch={false}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full glass-pill text-sm font-semibold text-white hover:border-[#ff6b9d]/50 transition-colors"
                >
                  <Info className="h-4 w-4 text-[#ff6b9d]" />
                  Details
                </Link>
                {current.trailer?.id && (
                  <button
                    type="button"
                    onClick={() => setTrailerOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-full glass-pill text-sm font-medium text-slate-100 hover:text-white hover:border-white/25 transition-colors cursor-pointer"
                  >
                    <Film className="h-4 w-4 text-[#a78bfa]" />
                    Trailer
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => toggleBookmark(current)}
                  aria-label={bookmarked ? "Remove from My List" : "Add to My List"}
                  className={`p-3 rounded-full glass-pill transition-colors cursor-pointer ${
                    bookmarked
                      ? "border-[#ff6b9d]/60 bg-[#ff6b9d]/20 text-[#ff6b9d]"
                      : "text-slate-200 hover:text-white"
                  }`}
                >
                  {bookmarked ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Bookmark className="h-4 w-4" />
                  )}
                </button>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Right Accent Poster + Carousel Pill Controls */}
          <div className="flex flex-col items-start lg:items-end gap-4">
            <Link
              href={`/anime/${current.id}`}
              prefetch={false}
              className="hidden lg:block w-44 aspect-[3/4.2] rounded-3xl overflow-hidden border border-white/20 shadow-2xl glass-card hover:-translate-y-1 transition-transform"
            >
              <img
                src={cover}
                alt={title}
                className="h-full w-full object-cover"
              />
            </Link>

            <div className="flex items-center gap-3 glass-panel rounded-full px-4 py-2">
              <button
                type="button"
                onClick={prevSlide}
                aria-label="Previous featured anime"
                className="p-1.5 rounded-full hover:bg-white/10 text-slate-200 transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-1.5">
                {slides.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Show slide ${i + 1}: ${getDisplayTitle(s.title)}`}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      i === index
                        ? "w-7 bg-gradient-to-r from-[#ff6b9d] to-[#a78bfa]"
                        : "w-2 bg-white/25 hover:bg-white/45"
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={nextSlide}
                aria-label="Next featured anime"
                className="p-1.5 rounded-full hover:bg-white/10 text-slate-200 transition-colors cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <span className="h-4 w-px bg-white/15" />

              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? "Resume featured carousel" : "Pause featured carousel"}
                className="p-1.5 rounded-full hover:bg-white/10 text-slate-200 transition-colors cursor-pointer"
              >
                {paused ? (
                  <Play className="h-3.5 w-3.5 fill-current text-[#ff6b9d]" />
                ) : (
                  <Pause className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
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
