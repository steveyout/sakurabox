import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { AnimeSummary, AnimeTitle, MediaFormat, MediaStatus } from "@/types/anime";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getDisplayTitle(title?: AnimeTitle | null): string {
  if (!title) return "Untitled Anime";
  return title.english || title.romaji || title.userPreferred || title.native || "Untitled Anime";
}

export function getAltTitle(title?: AnimeTitle | null): string {
  if (!title) return "";
  if (title.english && title.romaji && title.english !== title.romaji) {
    return title.romaji;
  }
  return title.native || "";
}

export function getBestCover(anime?: Pick<AnimeSummary, "coverImage"> | null): string {
  return (
    anime?.coverImage?.extraLarge ||
    anime?.coverImage?.large ||
    anime?.coverImage?.medium ||
    "/placeholder-poster.svg"
  );
}

export function stripHtml(html?: string | null): string {
  if (!html) return "";
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function formatFormat(format?: MediaFormat | null): string {
  switch (format) {
    case "TV":
      return "TV";
    case "TV_SHORT":
      return "TV Short";
    case "MOVIE":
      return "Movie";
    case "SPECIAL":
      return "Special";
    case "OVA":
      return "OVA";
    case "ONA":
      return "ONA";
    case "MUSIC":
      return "Music";
    default:
      return "Anime";
  }
}

export function formatStatus(status?: MediaStatus | null): string {
  switch (status) {
    case "RELEASING":
      return "Airing";
    case "FINISHED":
      return "Completed";
    case "NOT_YET_RELEASED":
      return "Upcoming";
    case "CANCELLED":
      return "Cancelled";
    case "HIATUS":
      return "Hiatus";
    default:
      return "Unknown";
  }
}

export function formatTimeSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function formatCountdown(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "Aired";
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${Math.max(1, mins)}m`;
}

export function getCurrentSeasonAndYear(): { season: "WINTER" | "SPRING" | "SUMMER" | "FALL"; year: number } {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  if (month <= 3) return { season: "WINTER", year };
  if (month <= 6) return { season: "SPRING", year };
  if (month <= 9) return { season: "SUMMER", year };
  return { season: "FALL", year };
}

export function getNextSeasonAndYear(): { season: "WINTER" | "SPRING" | "SUMMER" | "FALL"; year: number } {
  const { season, year } = getCurrentSeasonAndYear();
  switch (season) {
    case "WINTER":
      return { season: "SPRING", year };
    case "SPRING":
      return { season: "SUMMER", year };
    case "SUMMER":
      return { season: "FALL", year };
    case "FALL":
      return { season: "WINTER", year: year + 1 };
  }
}

export function formatAirDate(dateStr?: string | null): string | null {
  if (!dateStr) return null;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}
