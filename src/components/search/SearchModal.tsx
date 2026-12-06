"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Play, Search, Star, X } from "lucide-react";
import { useSearch } from "@/context/SearchContext";
import { searchAnime } from "@/lib/anilist";
import { attachDialogBehavior, closeTopLayerDialog } from "@/lib/dialog";
import { formatFormat, getBestCover, getDisplayTitle } from "@/lib/utils";
import type { AnimeSummary } from "@/types/anime";

export function SearchModal() {
  const { isOpen, closeSearch } = useSearch();
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AnimeSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    return attachDialogBehavior(dialog, () => closeSearch());
  }, [closeSearch]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
      setTimeout(() => inputRef.current?.focus(), 40);
    } else if (!isOpen && dialog.open) {
      void closeTopLayerDialog(dialog);
    }
  }, [isOpen]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await searchAnime({ search: trimmed, perPage: 8 });
        if (!cancelled) {
          setResults(res.media);
          setActiveIndex(0);
        }
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const handleClose = () => {
    void closeTopLayerDialog(dialogRef.current);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      handleClose();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length ? (prev - 1 + results.length) % results.length : 0
      );
    } else if (e.key === "Enter") {
      const selected = results[activeIndex];
      if (selected) {
        e.preventDefault();
        handleClose();
        router.push(`/anime/${selected.id}`);
      } else if (query.trim()) {
        e.preventDefault();
        handleClose();
        router.push(`/browse?q=${encodeURIComponent(query.trim())}`);
      }
    }
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="search-modal-title"
      className="sakura-dialog w-full max-w-2xl"
    >
      <div className="glass-panel-strong rounded-3xl overflow-hidden border border-white/15">
        <h1 id="search-modal-title" className="sr-only">
          Search Anime
        </h1>

        {/* Input Header */}
        <div className="flex items-center gap-3 px-4 sm:px-5 py-3.5 border-b border-white/10">
          {loading ? (
            <Loader2 className="h-5 w-5 text-[#ff6b9d] animate-spin shrink-0" />
          ) : (
            <Search className="h-5 w-5 text-[#ff6b9d] shrink-0" />
          )}
          <input
            ref={inputRef}
            type="search"
            autoFocus
            value={query}
            onChange={(e) => {
              const nextVal = e.target.value;
              setQuery(nextVal);
              if (!nextVal.trim()) {
                setResults([]);
                setLoading(false);
              }
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search anime titles (e.g. Solo Leveling, Frieren, One Piece)..."
            aria-label="Search anime titles"
            className="w-full bg-transparent text-sm sm:text-base text-white placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setResults([]);
                setLoading(false);
              }}
              className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded-lg bg-white/5 cursor-pointer"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close search dialog"
            className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[62vh] overflow-y-auto sakura-scroll p-3">
          {!query.trim() ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-slate-300">
                Type to search AniList or explore curated categories.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 px-4">
                {["Action", "Fantasy", "Romance", "Sci-Fi", "Thriller"].map((genre) => (
                  <Link
                    key={genre}
                    href={`/browse?genre=${encodeURIComponent(genre)}`}
                    prefetch={false}
                    onClick={handleClose}
                    className="px-3 py-1.5 rounded-xl glass-pill text-xs text-slate-200 hover:border-[#ff6b9d]/50 hover:text-white transition-colors"
                  >
                    {genre}
                  </Link>
                ))}
              </div>
            </div>
          ) : results.length === 0 && !loading ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No anime found matching &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <ul className="space-y-1.5">
              {results.map((anime, idx) => {
                const title = getDisplayTitle(anime.title);
                const isActive = idx === activeIndex;
                return (
                  <li key={anime.id}>
                    <div
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={`flex items-center gap-3.5 p-2.5 rounded-2xl transition-colors ${
                        isActive
                          ? "bg-white/10 border border-[#ff6b9d]/40"
                          : "border border-transparent hover:bg-white/[0.06]"
                      }`}
                    >
                      <Link
                        href={`/anime/${anime.id}`}
                        prefetch={false}
                        onClick={handleClose}
                        className="flex items-center gap-3.5 flex-1 min-w-0"
                      >
                        <img
                          src={getBestCover(anime)}
                          alt={title}
                          className="h-16 w-12 rounded-xl object-cover shrink-0 bg-slate-900"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-sm text-white truncate">
                            {title}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                            <span className="px-2 py-0.5 rounded-md bg-white/8 text-slate-200">
                              {formatFormat(anime.format)}
                            </span>
                            {anime.episodes && <span>{anime.episodes} ep</span>}
                            {anime.seasonYear && <span>{anime.seasonYear}</span>}
                            {anime.averageScore && (
                              <span className="inline-flex items-center gap-1 text-[#ff6b9d]">
                                <Star className="h-3 w-3 fill-[#ff6b9d]" />
                                {(anime.averageScore / 10).toFixed(1)}
                              </span>
                            )}
                          </div>
                        </div>
                      </Link>
                      <Link
                        href={`/watch/${anime.id}/1`}
                        prefetch={false}
                        onClick={handleClose}
                        aria-label={`Watch ${title} episode 1`}
                        className="shrink-0 p-2.5 rounded-xl sakura-gradient-btn text-white"
                      >
                        <Play className="h-4 w-4 fill-white" />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {query.trim() && (
          <div className="px-4 py-2.5 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
            <span>Use ↑ ↓ to navigate, Enter to open</span>
            <Link
              href={`/browse?q=${encodeURIComponent(query.trim())}`}
              prefetch={false}
              onClick={handleClose}
              className="inline-flex items-center gap-1 text-[#ff6b9d] hover:underline font-medium"
            >
              View all results <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>
    </dialog>
  );
}
