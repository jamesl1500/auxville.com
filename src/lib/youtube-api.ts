import "server-only";
import type { FoundSong } from "./types";
import { decodeTitle, watchUrl } from "./youtube";

const key = process.env.YOUTUBE_API_KEY;

/** Search needs a key. Without one, neighbors can still paste a link. */
export const canSearch = Boolean(key);

type SearchResponse = {
  items: {
    id: { videoId: string };
    snippet: {
      title: string;
      channelTitle: string;
      thumbnails: { medium?: { url: string }; default?: { url: string } };
    };
  }[];
};

/** Finds music videos that YouTube lets other sites play. */
export async function searchSongs(
  words: string,
): Promise<{ songs: FoundSong[] } | { error: string }> {
  if (!key) return { error: "Search isn't set up yet. Paste a YouTube link instead." };
  const query = new URLSearchParams({
    part: "snippet",
    type: "video",
    videoCategoryId: "10", // Music
    videoEmbeddable: "true",
    videoSyndicated: "true",
    maxResults: "8",
    // One spelling per search, so repeats come from the cache.
    q: words.toLowerCase().replace(/\s+/g, " "),
  });
  try {
    // The whole site shares a small daily search allowance, so keep answers for a day.
    const response = await fetch(`https://www.googleapis.com/youtube/v3/search?${query}`, {
      headers: { "X-Goog-Api-Key": key },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      const problem = await response.text();
      console.error("YouTube search failed", response.status, problem);
      return {
        error: /quotaExceeded|rateLimitExceeded/.test(problem)
          ? "Song search is used up for today. Paste a YouTube link instead."
          : "Song search isn't working right now. Paste a YouTube link instead.",
      };
    }
    const { items } = (await response.json()) as SearchResponse;
    return {
      songs: items.map(({ id, snippet }) => ({
        videoId: id.videoId,
        title: decodeTitle(snippet.title),
        channel: decodeTitle(snippet.channelTitle),
        thumbnail: (snippet.thumbnails.medium ?? snippet.thumbnails.default)?.url ?? null,
      })),
    };
  } catch (error) {
    console.error("YouTube search failed", error);
    return { error: "YouTube didn't answer. Try again in a minute." };
  }
}

/** Returns why a video can't play on a crib, or null when it can. */
export async function videoProblem(videoId: string): Promise<string | null> {
  const query = new URLSearchParams({ format: "json", url: watchUrl(videoId) });
  let status: number;
  try {
    const response = await fetch(`https://www.youtube.com/oembed?${query}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    status = response.status;
  } catch (error) {
    console.error("YouTube video check failed", error);
    return "YouTube didn't answer. Try again in a minute.";
  }
  if (status === 200) return null;
  if (status === 401 || status === 403) {
    return "The owner of that video doesn't let it play on other sites. Try another upload of the song.";
  }
  if (status === 400 || status === 404) {
    return "YouTube can't find that video. Check the link and try again.";
  }
  return "YouTube didn't answer. Try again in a minute.";
}
