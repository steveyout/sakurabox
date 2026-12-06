import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin).replace(/\/+$/, "");
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const storedState = req.cookies.get("anilist_oauth_state")?.value;

  if (!code || !state || !storedState || state !== storedState) {
    return NextResponse.redirect(`${appUrl}/watchlist?auth=invalid_state`);
  }

  const clientId = process.env.ANILIST_CLIENT_ID?.trim();
  const clientSecret = process.env.ANILIST_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${appUrl}/watchlist?auth=not_configured`);
  }

  try {
    const tokenRes = await fetch("https://anilist.co/api/v2/oauth/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        grant_type: "authorization_code",
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${appUrl}/api/auth/anilist/callback`,
        code,
      }),
    });

    const tokenJson = await tokenRes.json().catch(() => null);
    if (!tokenRes.ok || !tokenJson?.access_token) {
      const reason =
        tokenJson?.hint ||
        tokenJson?.message ||
        tokenJson?.error_description ||
        tokenJson?.error ||
        `HTTP ${tokenRes.status}`;
      console.error("[AniList OAuth Token Error]", tokenRes.status, tokenJson);
      return NextResponse.redirect(
        `${appUrl}/watchlist?auth=token_failed&reason=${encodeURIComponent(String(reason))}`
      );
    }

    const response = NextResponse.redirect(`${appUrl}/watchlist?auth=success`);
    response.cookies.delete("anilist_oauth_state");
    response.cookies.set("anilist_token", tokenJson.access_token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: typeof tokenJson.expires_in === "number" ? tokenJson.expires_in : 60 * 60 * 24 * 30,
    });
    return response;
  } catch {
    return NextResponse.redirect(`${appUrl}/watchlist?auth=error`);
  }
}
