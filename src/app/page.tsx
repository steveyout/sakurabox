import React from "react";
import { unstable_noStore as noStore } from "next/cache";
import { getHomeData } from "@/lib/anilist";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { ContinueWatchingRail } from "@/components/home/ContinueWatchingRail";
import { AnimeCarousel } from "@/components/anime/AnimeCarousel";

export const revalidate = 900;

function formatSeasonLabel(season: string, year: number): string {
  const cap = season.charAt(0) + season.slice(1).toLowerCase();
  return `${cap} ${year}`;
}

export default async function HomePage() {
  let homeData;
  try {
    homeData = await getHomeData();
  } catch {
    homeData = null;
  }

  if (!homeData) {
    // Never cache an error screen in Next.js ISR
    noStore();
    return (
      <div className="mx-auto max-w-4xl px-4 pt-36 text-center space-y-4">
        <div className="glass-panel rounded-3xl p-8">
          <h1 className="font-display text-2xl font-bold text-white">
            Unable to reach AniList right now
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            We couldn&apos;t load the anime catalog right now. Please refresh in a moment.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <HeroCarousel items={homeData.trending} />

      <div className="relative z-10 -mt-10 mx-auto max-w-7xl px-4 sm:px-6 space-y-10">
        <ContinueWatchingRail />

        <AnimeCarousel
          title="Top 10 Today"
          items={homeData.trending.slice(0, 10)}
          viewAllHref="/browse?sort=TRENDING_DESC"
          ranked
        />

        <AnimeCarousel
          title={`Airing — ${formatSeasonLabel(homeData.currentSeason.season, homeData.currentSeason.year)}`}
          items={homeData.season}
          viewAllHref={`/browse?season=${homeData.currentSeason.season}&year=${homeData.currentSeason.year}`}
        />

        <AnimeCarousel
          title="Trending Series"
          items={homeData.trending}
          viewAllHref="/browse?sort=TRENDING_DESC"
        />

        <AnimeCarousel
          title="All-Time Popular"
          items={homeData.popular}
          viewAllHref="/browse?sort=POPULARITY_DESC"
        />

        <AnimeCarousel
          title="Top Rated"
          items={homeData.topRated}
          viewAllHref="/browse?sort=SCORE_DESC"
        />

        <AnimeCarousel
          title={`Upcoming — ${formatSeasonLabel(homeData.nextSeason.season, homeData.nextSeason.year)}`}
          items={homeData.upcoming}
          viewAllHref={`/browse?season=${homeData.nextSeason.season}&year=${homeData.nextSeason.year}`}
        />
      </div>
    </div>
  );
}
