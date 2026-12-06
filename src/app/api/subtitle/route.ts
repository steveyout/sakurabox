import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function srtToVtt(raw: string): string {
  const cleaned = raw.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  if (/^\s*WEBVTT/i.test(cleaned)) {
    return cleaned;
  }
  const converted = cleaned.replace(
    /(\d{2}:\d{2}:\d{2}),(\d{3})/g,
    (_m, hms, ms) => `${hms}.${ms}`
  );
  return `WEBVTT\n\n${converted}\n`;
}

export async function GET(req: NextRequest) {
  const rawUrl = req.nextUrl.searchParams.get("url")?.trim();
  if (!rawUrl) {
    return NextResponse.json({ error: "Missing url parameter" }, { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return NextResponse.json({ error: "Invalid subtitle URL" }, { status: 400 });
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return NextResponse.json({ error: "Unsupported protocol" }, { status: 400 });
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    const upstream = await fetch(parsed.toString(), {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
        Referer: `${parsed.origin}/`,
        Origin: parsed.origin,
      },
      signal: controller.signal,
    }).finally(() => clearTimeout(timeout));

    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Upstream subtitle error (${upstream.status})` },
        { status: upstream.status }
      );
    }

    const text = await upstream.text();
    const vtt = srtToVtt(text);

    return new NextResponse(vtt, {
      status: 200,
      headers: {
        "Content-Type": "text/vtt; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Subtitle proxy failed";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
