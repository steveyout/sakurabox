import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SakuraBox — Watch Anime Online",
    short_name: "SakuraBox",
    description:
      "Stream trending, seasonal, and classic anime online in HD with Sub & Dub, episode tracking, and weekly airing schedules.",
    start_url: "/",
    display: "standalone",
    background_color: "#0a0714",
    theme_color: "#0a0714",
    orientation: "any",
    categories: ["entertainment", "video"],
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
