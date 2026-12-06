import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAnimeDetails } from "@/lib/anilist";
import { WatchClient } from "@/components/watch/WatchClient";
import { getBestCover, getDisplayTitle, stripHtml } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string; ep: string }>;
}): Promise<Metadata> {
  const { id, ep } = await params;
  const animeId = Number(id);
  const episode = Math.max(1, parseInt(ep, 10) || 1);
  if (!Number.isFinite(animeId) || animeId <= 0) {
    return { title: "Watch Anime" };
  }

  const anime = await getAnimeDetails(animeId);
  if (!anime) {
    return { title: "Episode Not Found" };
  }

  const animeTitle = getDisplayTitle(anime.title);
  const title = `${animeTitle} Episode ${episode}`;
  const rawDesc =
    stripHtml(anime.description) ||
    `Watch ${animeTitle} Episode ${episode} online in HD Sub & Dub on SakuraBox.`;
  const description = rawDesc.length > 160 ? `${rawDesc.slice(0, 157)}...` : rawDesc;
  const image =
    anime.streamingEpisodes?.[episode - 1]?.thumbnail ||
    anime.bannerImage ||
    getBestCover(anime);

  return {
    title,
    description,
    openGraph: {
      type: "video.episode",
      title: `${title} — SakuraBox`,
      description,
      images: image ? [{ url: image, alt: title }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} — SakuraBox`,
      description,
      images: image ? [image] : undefined,
    },
  };
}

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
