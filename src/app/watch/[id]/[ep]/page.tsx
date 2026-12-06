import React from "react";
import { notFound } from "next/navigation";
import { getAnimeDetails } from "@/lib/anilist";
import { WatchClient } from "@/components/watch/WatchClient";

export const dynamic = "force-dynamic";

export default async function WatchPage({
  params,
}: {
  params: Promise<{ id: string; ep: string }>;
}) {
  const { id, ep } = await params;
  const animeId = Number(id);
  const episode = Math.max(1, parseInt(ep, 10) || 1);

  if (!Number.isFinite(animeId) || animeId <= 0) {
    notFound();
  }

  const anime = await getAnimeDetails(animeId);
  if (!anime) {
    notFound();
  }

  return <WatchClient anime={anime} episode={episode} />;
}
