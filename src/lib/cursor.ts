/** Reads a `?before=` timestamp, ignoring anything that isn't one. */
export function cursor(value: string | string[] | undefined) {
  return typeof value === "string" && !Number.isNaN(Date.parse(value)) ? value : undefined;
}
