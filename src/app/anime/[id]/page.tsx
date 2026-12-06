import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAnimeDetails } from "@/lib/anilist";
import { AnimeDetailView } from "@/components/anime/AnimeDetailView";
import { getBestCover, getDisplayTitle, stripHtml } from "@/lib/utils";

export const revalidate = 600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isFinite(numericId) || numericId <= 0) {
    return { title: "Anime Not Found" };
  }

  const anime = await getAnimeDetails(numericId);
  if (!anime) {
    return { title: "Anime Not Found" };
  }

  const title = getDisplayTitle(anime.title);
  const rawDesc = stripHtml(anime.description) || `Watch ${title} in HD Sub & Dub on SakuraBox.`;
  const description = rawDesc.length > 160 ? `${rawDesc.slice(0, 157)}...` : rawDesc;
  const image = anime.bannerImage || getBestCover(anime);

  return {
    title,
    description,
    openGraph: {
      type: "video.tv_show",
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

export default async function AnimeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isFinite(numericId) || numericId <= 0) {
    notFound();
  }

  const anime = await getAnimeDetails(numericId);
  if (!anime) {
    notFound();
  }

  return <AnimeDetailView anime={anime} />;
}
