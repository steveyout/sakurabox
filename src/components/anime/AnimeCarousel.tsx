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
  ranked?: boolean;
}

export function AnimeCarousel({
  title,
  items,
  viewAllHref,
  ranked = false,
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
    <section className="space-y-3 group/row relative">
      <div className="flex items-center justify-between gap-4">
        {viewAllHref ? (
          <Link
            href={viewAllHref}
            prefetch={false}
            className="inline-flex items-center gap-1.5 group/heading"
          >
            <h2 className="font-display text-lg md:text-[22px] font-semibold tracking-tight text-white">
              {title}
            </h2>
            <ChevronRight className="h-5 w-5 text-white/55 group-hover/heading:text-white group-hover/heading:translate-x-0.5 transition-all" />
          </Link>
        ) : (
          <h2 className="font-display text-lg md:text-[22px] font-semibold tracking-tight text-white">
            {title}
          </h2>
        )}
      </div>

      <div className="relative">
        {/* BoredFlix Hover Edge Chevrons */}
        <button
          type="button"
          onClick={() => scrollByAmount(-1)}
          aria-label={`Scroll ${title} left`}
          className="hidden md:inline-flex opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 absolute left-2 top-1/2 -translate-y-1/2 z-30 h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/55 backdrop-blur-xl text-white hover:bg-black/80 transition-all cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => scrollByAmount(1)}
          aria-label={`Scroll ${title} right`}
          className="hidden md:inline-flex opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 absolute right-2 top-1/2 -translate-y-1/2 z-30 h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/55 backdrop-blur-xl text-white hover:bg-black/80 transition-all cursor-pointer"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        <div ref={trackRef} className="carousel-track gap-2.5 md:gap-3.5">
          {items.map((anime, idx) =>
            ranked ? (
              <div
                key={anime.id}
                className="shrink-0 flex items-end pl-1"
              >
                <span
                  aria-hidden="true"
                  className="bf-rank text-[72px] sm:text-[96px] md:text-[118px] -mr-3 sm:-mr-4 pb-1 z-0"
                >
                  {idx + 1}
                </span>
                <div className="relative z-10 w-[132px] sm:w-[162px] md:w-[184px] flex flex-col">
                  <AnimeCard anime={anime} index={idx} />
                </div>
              </div>
            ) : (
              <div
                key={anime.id}
                className="w-[136px] sm:w-[170px] md:w-[192px] shrink-0 flex flex-col"
              >
                <AnimeCard anime={anime} index={idx} />
              </div>
            )
          )}
        </div>
      </div>
    </section>
  );
}
