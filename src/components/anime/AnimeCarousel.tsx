"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimeCard } from "@/components/anime/AnimeCard";
import type { AnimeSummary } from "@/types/anime";

interface AnimeCarouselProps {
  title: string;
  subtitle?: string;
  items: AnimeSummary[];
  viewAllHref?: string;
}

export function AnimeCarousel({
  title,
  subtitle,
  items,
  viewAllHref,
}: AnimeCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  if (!items || items.length === 0) return null;

  const scrollByAmount = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(300, el.clientWidth * 0.78) * dir;
    el.scrollBy({ left: distance, behavior: "smooth" });
  };

  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <span className="h-5 w-1 rounded-full bg-gradient-to-b from-[#ff6b9d] to-[#a78bfa]" />
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-xs sm:text-sm text-slate-400 pl-3.5">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {viewAllHref && (
            <Link
              href={viewAllHref}
              prefetch={false}
              className="text-xs sm:text-sm font-medium text-[#ff6b9d] hover:text-pink-300 transition-colors mr-1"
            >
              View all
            </Link>
          )}
          <button
            type="button"
            onClick={() => scrollByAmount(-1)}
            aria-label={`Scroll ${title} left`}
            className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-xl glass-pill text-slate-300 hover:text-white hover:border-[#ff6b9d]/50 transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount(1)}
            aria-label={`Scroll ${title} right`}
            className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-xl glass-pill text-slate-300 hover:text-white hover:border-[#ff6b9d]/50 transition-colors cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="carousel-track"
      >
        {items.map((anime, idx) => (
          <div
            key={anime.id}
            className="w-[152px] sm:w-[178px] md:w-[192px] shrink-0 flex flex-col"
          >
            <AnimeCard anime={anime} index={idx} />
          </div>
        ))}
      </div>
    </section>
  );
}
