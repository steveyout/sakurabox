import crypto from "crypto";

const DEFAULT_API_BASE = "https://api.youplex.site";
const BROWSER_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36";

export function getYouPlexBaseUrl(): string {
  return (process.env.YOUPLEX_API_BASE || DEFAULT_API_BASE).replace(/\/+$/, "");
}

export function computeScrapeToken(type: string, id: string | number): {
  ts: string;
  sig: string;
  headerValue: string;
} {
  const secret =
    process.env.SCRAPER_SECRET || "yp_sw_v6_9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c";
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = crypto
    .createHmac("sha256", secret)
    .update(`${type}:${id}:${ts}`)
    .digest("hex")
    .slice(0, 32);

  return {
    ts,
    sig,
    headerValue: `${ts}.${sig}`,
  };
}

export async function youplexFetch(
  path: string,
  tokenType: string,
  tokenId: string | number,
  init?: RequestInit & { timeoutMs?: number }
): Promise<Response> {
  const baseUrl = getYouPlexBaseUrl();
  const { ts, sig, headerValue } = computeScrapeToken(tokenType, tokenId);

  const url = new URL(`${baseUrl}${path.startsWith("/") ? path : `/${path}`}`);
  url.searchParams.set("_ts", ts);
  url.searchParams.set("_sig", sig);

  const headers = new Headers(init?.headers);
  headers.set("User-Agent", BROWSER_USER_AGENT);
  headers.set("Origin", "https://youplex.site");
  headers.set("Referer", "https://youplex.site/");
  headers.set("Accept", "application/json");
  headers.set("X-Scraper-Token", headerValue);

  if (process.env.INTERNAL_API_KEY) {
    headers.set("X-Internal-Key", process.env.INTERNAL_API_KEY);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), init?.timeoutMs ?? 25000);

  try {
    return await fetch(url.toString(), {
      ...init,
      headers,
      signal: controller.signal,
      cache: "no-store",
    });
  } finally {
    clearTimeout(timeout);
  }
}
