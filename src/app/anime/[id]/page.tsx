import React from "react";
import { notFound } from "next/navigation";
import { getAnimeDetails } from "@/lib/anilist";
import { AnimeDetailView } from "@/components/anime/AnimeDetailView";

export const revalidate = 600;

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
