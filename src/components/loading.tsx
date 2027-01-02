/** Stands in for a page while its data streams. Each page needs its own boundary around this:
 *  one in a shared layout stays mounted between pages, so navigations would wait on the data. */
export function Loading() {
  return (
    <p role="status" className="shell font-semibold">
      Loading…
    </p>
  );
}
