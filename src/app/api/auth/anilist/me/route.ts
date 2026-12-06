import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const ANILIST_ENDPOINT = "https://graphql.anilist.co";

const VIEWER_AND_LISTS_QUERY = `
  query ViewerAndLists {
    Viewer {
      id
      name
      siteUrl
      avatar {
        large
        medium
      }
    }
  }
`;

const LIST_COLLECTION_QUERY = `
  query UserAnimeList($userId: Int) {
    MediaListCollection(userId: $userId, type: ANIME, sort: UPDATED_TIME_DESC) {
      lists {
        name
        status
        entries {
          id
          mediaId
          status
          score
          progress
          updatedAt
          media {
            id
            idMal
            format
            status
            episodes
            averageScore
            season
            seasonYear
            genres
            title {
              romaji
              english
              native
            }
            coverImage {
              extraLarge
              large
              medium
              color
            }
            bannerImage
            nextAiringEpisode {
              airingAt
              timeUntilAiring
              episode
            }
          }
        }
      }
    }
  }
`;

const SAVE_MEDIA_LIST_MUTATION = `
  mutation SaveMediaListEntry($mediaId: Int, $status: MediaListStatus, $progress: Int, $score: Float) {
    SaveMediaListEntry(mediaId: $mediaId, status: $status, progress: $progress, score: $score) {
      id
      mediaId
      status
      progress
      score
      updatedAt
    }
  }
`;

const DELETE_MEDIA_LIST_MUTATION = `
  mutation DeleteMediaListEntry($id: Int) {
    DeleteMediaListEntry(id: $id) {
      deleted
    }
  }
`;

async function queryAniListWithToken(token: string, query: string, variables?: Record<string, unknown>) {
  const res = await fetch(ANILIST_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });
  const json = await res.json();
  if (!res.ok || json.errors) {
    throw new Error(json?.errors?.[0]?.message || `AniList error (${res.status})`);
  }
  return json.data;
}

export async function GET(req: NextRequest) {
  const configured = Boolean(process.env.ANILIST_CLIENT_ID?.trim() && process.env.ANILIST_CLIENT_SECRET?.trim());
  const token = req.cookies.get("anilist_token")?.value;

  if (!token) {
    return NextResponse.json({
      configured,
      authenticated: false,
      user: null,
      entries: [],
    });
  }

  try {
    const viewerData = await queryAniListWithToken(token, VIEWER_AND_LISTS_QUERY);
    const user = viewerData?.Viewer;
    if (!user) {
      const res = NextResponse.json({ configured, authenticated: false, user: null, entries: [] });
      res.cookies.delete("anilist_token");
      return res;
    }

    const listData = await queryAniListWithToken(token, LIST_COLLECTION_QUERY, { userId: user.id });
    const rawLists = listData?.MediaListCollection?.lists || [];
    const entries = rawLists.flatMap((l: { entries?: unknown[] }) => l.entries || []);

    return NextResponse.json({
      configured,
      authenticated: true,
      user,
      entries,
    });
  } catch {
    return NextResponse.json({
      configured,
      authenticated: false,
      user: null,
      entries: [],
    });
  }
}

export async function POST(req: NextRequest) {
  const token = req.cookies.get("anilist_token")?.value;
  if (!token) {
    return NextResponse.json({ error: "Not authenticated with AniList" }, { status: 401 });
  }

  try {
    const body = await req.json();
    if (body?.action === "delete" && typeof body.entryId === "number") {
      const data = await queryAniListWithToken(token, DELETE_MEDIA_LIST_MUTATION, {
        id: body.entryId,
      });
      return NextResponse.json({ success: true, data });
    }

    const mediaId = Number(body?.mediaId);
    if (!Number.isFinite(mediaId)) {
      return NextResponse.json({ error: "Valid mediaId is required" }, { status: 400 });
    }

    const variables: Record<string, unknown> = { mediaId };
    if (body.status) variables.status = body.status;
    if (typeof body.progress === "number") variables.progress = Math.max(0, Math.floor(body.progress));
    if (typeof body.score === "number") variables.score = body.score;

    const data = await queryAniListWithToken(token, SAVE_MEDIA_LIST_MUTATION, variables);
    return NextResponse.json({ success: true, entry: data?.SaveMediaListEntry });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "AniList mutation failed" },
      { status: 500 }
    );
  }
}
