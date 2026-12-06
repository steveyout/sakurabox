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
    <div className="space-y-12">
      <HeroCarousel items={homeData.trending} />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-12">
        <ContinueWatchingRail />

        <AnimeCarousel
          title="Trending Now"
          subtitle="What anime fans are watching right now"
          items={homeData.trending}
          viewAllHref="/browse?sort=TRENDING_DESC"
        />

        <AnimeCarousel
          title={`Airing — ${formatSeasonLabel(homeData.currentSeason.season, homeData.currentSeason.year)}`}
          subtitle="Top seasonal simulcasts"
          items={homeData.season}
          viewAllHref={`/browse?season=${homeData.currentSeason.season}&year=${homeData.currentSeason.year}`}
        />

        <AnimeCarousel
          title="All-Time Popular"
          subtitle="Essential anime beloved across the community"
          items={homeData.popular}
          viewAllHref="/browse?sort=POPULARITY_DESC"
        />

        <AnimeCarousel
          title="Top Rated"
          subtitle="Highest scored series & films on AniList"
          items={homeData.topRated}
          viewAllHref="/browse?sort=SCORE_DESC"
        />

        <AnimeCarousel
          title={`Upcoming — ${formatSeasonLabel(homeData.nextSeason.season, homeData.nextSeason.year)}`}
          subtitle="Anticipated premieres next season"
          items={homeData.upcoming}
          viewAllHref={`/browse?season=${homeData.nextSeason.season}&year=${homeData.nextSeason.year}`}
        />
      </div>
    </div>
  );
}
