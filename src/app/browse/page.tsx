import React, { Suspense } from "react";
import { searchAnime } from "@/lib/anilist";
import { BrowseClient } from "@/components/browse/BrowseClient";
import type { MediaFormat, MediaSeason, MediaStatus } from "@/types/anime";

export const dynamic = "force-dynamic";

export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const genre = typeof sp.genre === "string" ? sp.genre.split(",").filter(Boolean) : undefined;
  const season = typeof sp.season === "string" ? (sp.season as MediaSeason) : undefined;
  const year = typeof sp.year === "string" && sp.year ? Number(sp.year) : undefined;
  const format = typeof sp.format === "string" ? (sp.format as MediaFormat) : undefined;
  const status = typeof sp.status === "string" ? (sp.status as MediaStatus) : undefined;
  const sort = typeof sp.sort === "string" ? sp.sort : "TRENDING_DESC";

  let initial;
  try {
    initial = await searchAnime({
      search: q,
      genres: genre,
      season,
      year,
      format,
      status,
      sort,
      page: 1,
      perPage: 24,
    });
  } catch {
    initial = {
      media: [],
      pageInfo: { total: 0, currentPage: 1, lastPage: 1, hasNextPage: false },
    };
  }

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 pt-28 text-sm text-slate-400">
          Loading catalog...
        </div>
      }
    >
      <BrowseClient
        initialMedia={initial.media}
        initialHasNextPage={initial.pageInfo.hasNextPage}
        initialTotal={initial.pageInfo.total}
      />
    </Suspense>
  );
}
