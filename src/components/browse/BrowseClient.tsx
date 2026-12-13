"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { ANILIST_GENRES, searchAnime } from "@/lib/anilist";
import { AnimeCard } from "@/components/anime/AnimeCard";
import type {
  AnimeSummary,
  MediaFormat,
  MediaSeason,
  MediaStatus,
} from "@/types/anime";

interface BrowseClientProps {
  initialMedia: AnimeSummary[];
  initialHasNextPage: boolean;
  initialTotal: number;
}

const SEASONS: MediaSeason[] = ["WINTER", "SPRING", "SUMMER", "FALL"];
const FORMATS: { value: MediaFormat; label: string }[] = [
  { value: "TV", label: "TV Series" },
  { value: "MOVIE", label: "Movie" },
  { value: "OVA", label: "OVA" },
  { value: "ONA", label: "ONA" },
  { value: "SPECIAL", label: "Special" },
];
const STATUSES: { value: MediaStatus; label: string }[] = [
  { value: "RELEASING", label: "Airing" },
  { value: "FINISHED", label: "Completed" },
  { value: "NOT_YET_RELEASED", label: "Upcoming" },
];
const SORTS = [
  { value: "TRENDING_DESC", label: "Trending" },
  { value: "POPULARITY_DESC", label: "Most Popular" },
  { value: "SCORE_DESC", label: "Highest Score" },
  { value: "START_DATE_DESC", label: "Newest" },
];

export function BrowseClient({
  initialMedia,
  initialHasNextPage,
  initialTotal,
}: BrowseClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [selectedGenres, setSelectedGenres] = useState<string[]>(() => {
    const g = searchParams.get("genre");
    return g ? g.split(",").filter(Boolean) : [];
  });
  const [season, setSeason] = useState<string>(searchParams.get("season") || "");
  const [year, setYear] = useState<string>(searchParams.get("year") || "");
  const [format, setFormat] = useState<string>(searchParams.get("format") || "");
  const [status, setStatus] = useState<string>(searchParams.get("status") || "");
  const [sort, setSort] = useState<string>(
    searchParams.get("sort") || "TRENDING_DESC"
  );

  const [items, setItems] = useState<AnimeSummary[]>(initialMedia);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(initialHasNextPage);
  const [total, setTotal] = useState(initialTotal);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const hasMountedRef = useRef(false);

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 30 }, (_, i) => String(currentYear + 1 - i));

  const fetchFiltered = useCallback(
    async (targetPage: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);

      try {
        const res = await searchAnime({
          search: query || undefined,
          genres: selectedGenres.length ? selectedGenres : undefined,
          season: (season as MediaSeason) || undefined,
          year: year ? Number(year) : undefined,
          format: (format as MediaFormat) || undefined,
          status: (status as MediaStatus) || undefined,
          sort,
          page: targetPage,
          perPage: 24,
        });
        setItems((prev) => (append ? [...prev, ...res.media] : res.media));
        setHasNextPage(res.pageInfo.hasNextPage);
        setTotal(res.pageInfo.total);
        setPage(targetPage);
      } catch {
        // Keep current list on transient error
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [query, selectedGenres, season, year, format, status, sort]
  );

  // Sync URL + refetch on filter changes (debounced for query; skip initial duplicate fetch if SSR already provided data)
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      if (initialMedia.length > 0) return;
    }

    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (selectedGenres.length) params.set("genre", selectedGenres.join(","));
    if (season) params.set("season", season);
    if (year) params.set("year", year);
    if (format) params.set("format", format);
    if (status) params.set("status", status);
    if (sort && sort !== "TRENDING_DESC") params.set("sort", sort);

    const qs = params.toString();
    router.replace(qs ? `/browse?${qs}` : "/browse", { scroll: false });

    const timer = setTimeout(() => {
      void fetchFiltered(1, false);
    }, 260);
    return () => clearTimeout(timer);
  }, [query, selectedGenres, season, year, format, status, sort, router, fetchFiltered, initialMedia.length]);

  const toggleGenre = (genre: string) => {
    setSelectedGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const resetAll = () => {
    setQuery("");
    setSelectedGenres([]);
    setSeason("");
    setYear("");
    setFormat("");
    setStatus("");
    setSort("TRENDING_DESC");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-24 sm:pt-28 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-white">
            Explore Anime
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {total ? `${total.toLocaleString()} titles indexed from AniList` : "Discover your next favorite series"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl glass-pill text-xs font-medium text-slate-200 hover:text-white cursor-pointer"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#ff6b9d]" />
            {showFilters ? "Hide Filters" : "Show Filters"}
          </button>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-pill text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Search Input */}
          <div className="lg:col-span-2 relative flex items-center">
            <Search className="absolute left-3.5 h-4 w-4 text-[#ff6b9d] pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles..."
              aria-label="Search anime titles"
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/[0.05] border border-white/10 text-sm text-white placeholder:text-slate-400 focus:border-[#ff6b9d]/60 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by season"
            value={season}
            onChange={(e) => setSeason(e.target.value)}
            className="px-3.5 py-2.5 rounded-2xl bg-[#101120] border border-white/10 text-sm text-slate-100 focus:border-[#ff6b9d]/60 focus:outline-none"
          >
            <option value="">All Seasons</option>
            {SEASONS.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0) + s.slice(1).toLowerCase()}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by year"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="px-3.5 py-2.5 rounded-2xl bg-[#101120] border border-white/10 text-sm text-slate-100 focus:border-[#ff6b9d]/60 focus:outline-none"
          >
            <option value="">All Years</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by format"
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className="px-3.5 py-2.5 rounded-2xl bg-[#101120] border border-white/10 text-sm text-slate-100 focus:border-[#ff6b9d]/60 focus:outline-none"
          >
            <option value="">All Formats</option>
            {FORMATS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort results"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="px-3.5 py-2.5 rounded-2xl bg-[#101120] border border-white/10 text-sm text-slate-100 focus:border-[#ff6b9d]/60 focus:outline-none"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                Sort: {s.label}
              </option>
            ))}
          </select>
        </div>

        {showFilters && (
          <div className="space-y-3 pt-2 border-t border-white/[0.08]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-400 mr-1">Status:</span>
              {STATUSES.map((st) => {
                const active = status === st.value;
                return (
                  <button
                    key={st.value}
                    type="button"
                    onClick={() => setStatus(active ? "" : st.value)}
                    className={`px-3 py-1 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-[#ff6b9d]/25 border border-[#ff6b9d]/50 text-white"
                        : "glass-pill text-slate-300 hover:text-white"
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-medium text-slate-400 mr-1">Genres:</span>
              {ANILIST_GENRES.map((genre) => {
                const active = selectedGenres.includes(genre);
                return (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => toggleGenre(genre)}
                    className={`px-2.5 py-1 rounded-xl text-xs transition-colors cursor-pointer ${
                      active
                        ? "bg-gradient-to-r from-[#ff6b9d]/30 to-[#a78bfa]/30 border border-[#ff6b9d]/50 text-white font-medium"
                        : "bg-white/[0.04] border border-white/[0.08] text-slate-300 hover:text-white hover:border-white/20"
                    }`}
                  >
                    {genre}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[3/4.8] rounded-2xl glass-card animate-pulse bg-white/[0.04]"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center space-y-3">
          <p className="text-base font-medium text-white">No anime matched those filters.</p>
          <p className="text-sm text-slate-400">
            Try removing a genre or broadening your search terms.
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl sakura-gradient-btn text-sm font-semibold text-white cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {items.map((anime, idx) => (
              <AnimeCard
                key={`${anime.id}-${idx}`}
                anime={anime}
                index={idx % 12}
                variant="grid"
              />
            ))}
          </div>

          {hasNextPage && (
            <div className="pt-4 flex justify-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => void fetchFiltered(page + 1, true)}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl glass-pill text-sm font-semibold text-white hover:border-[#ff6b9d]/50 disabled:opacity-50 cursor-pointer"
              >
                {loadingMore && <Loader2 className="h-4 w-4 animate-spin text-[#ff6b9d]" />}
                {loadingMore ? "Loading..." : "Load More Anime"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
