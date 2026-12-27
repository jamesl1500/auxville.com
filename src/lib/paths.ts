/** Returns `value` only if it is a path on this site, so `?next=` can't send people elsewhere. */
export function localPath(value: unknown, fallback = "/home") {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  try {
    const url = new URL(value, "http://local");
    return url.origin === "http://local" ? url.pathname + url.search : fallback;
  } catch {
    return fallback;
  }
}
