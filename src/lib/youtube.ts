const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const HOSTS = /^(?:(?:www|m|music)\.)?youtube(?:-nocookie)?\.com$/;

/**
 * Reads what a neighbor typed as a link. Returns null when it isn't one, so it can be searched for
 * instead. A link that isn't a YouTube video has a null `videoId`.
 */
export function parseLink(input: string): { videoId: string | null } | null {
  const text = input.trim();
  if (/\s/.test(text) || !/^(?:https?:\/\/|(?:[a-z0-9-]+\.)+[a-z]{2,}\/)/i.test(text)) return null;
  let url: URL;
  try {
    url = new URL(/^https?:/i.test(text) ? text : `https://${text}`);
  } catch {
    return { videoId: null };
  }
  const [first, second] = url.pathname.split("/").filter(Boolean);
  let id: string | null | undefined = null;
  if (url.hostname === "youtu.be") id = first;
  else if (HOSTS.test(url.hostname)) {
    id = ["embed", "shorts", "live"].includes(first) ? second : url.searchParams.get("v");
  }
  return { videoId: id && VIDEO_ID.test(id) ? id : null };
}

export const watchUrl = (videoId: string) => `https://www.youtube.com/watch?v=${videoId}`;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" };

/** YouTube's search sends titles with HTML entities in them. */
export const decodeTitle = (title: string) =>
  title.replace(/&(amp|lt|gt|quot|#39);/g, (_, name: string) => ENTITIES[name]);
