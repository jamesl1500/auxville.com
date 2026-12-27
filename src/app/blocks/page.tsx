import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { BlockLinks, SearchForm } from "@/components/places";
import { getViewer } from "@/lib/data";
import { getBlocks, getRepped, type BlockRow } from "@/lib/places";

export const metadata: Metadata = { title: "Blocks" };

const STATES: Record<string, string> = {
  AL: "Alabama",
  AR: "Arkansas",
  DC: "Washington, DC",
  DE: "Delaware",
  FL: "Florida",
  GA: "Georgia",
  KY: "Kentucky",
  LA: "Louisiana",
  MD: "Maryland",
  MO: "Missouri",
  MS: "Mississippi",
  NC: "North Carolina",
  OH: "Ohio",
  OK: "Oklahoma",
  PA: "Pennsylvania",
  SC: "South Carolina",
  TN: "Tennessee",
  TX: "Texas",
  VA: "Virginia",
  WV: "West Virginia",
};
const stateOf = (place: string) => place.match(/, ([A-Z]{2})$/)?.[1] ?? place;

export default function BlocksPage(props: PageProps<"/blocks">) {
  return (
    <Suspense fallback={<Loading />}>
      <BlocksContent {...props} />
    </Suspense>
  );
}

async function BlocksContent({ searchParams }: PageProps<"/blocks">) {
  const { q } = await searchParams;
  const search = typeof q === "string" ? q.slice(0, 60) : "";
  const [viewer, blocks] = await Promise.all([getViewer(), getBlocks(search)]);
  const repped = viewer && !search ? await getRepped(viewer.id) : [];
  const cities = blocks.filter((block) => block.kind === "city");
  const campuses = blocks.filter((block) => block.kind === "hbcu");

  return (
    <div className="shell space-y-6">
      <div>
        <h1 className="font-bubble text-3xl">Blocks</h1>
        <p>Rep up to three: where you’re from, where you’re at, and where you went to school.</p>
      </div>
      <SearchForm action="/blocks" search={search} label="City, school, state or nickname" />

      {repped.length > 0 && (
        <section className="box">
          <h2 className="box-title">You rep</h2>
          <BlockLinks blocks={repped} />
        </section>
      )}

      {blocks.length === 0 && (
        <p className="box box-body">No blocks match “{search}”. Try a bigger city nearby.</p>
      )}

      {cities.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-xl font-bold">Cities</h2>
            {campuses.length > 0 && (
              <a href="#hbcus" className="link">
                Jump to HBCUs
              </a>
            )}
          </div>
          <ul className="flex flex-wrap gap-2">
            {cities.map((block) => (
              <li key={block.id}>
                <Link href={`/block/${block.slug}`} className="sign">
                  {block.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {campuses.length > 0 && (
        <section id="hbcus" className="box">
          <h2 className="box-title">HBCUs</h2>
          <div className="box-body gap-6 sm:columns-2 lg:columns-3">
            {byState(campuses).map(([state, schools]) => (
              <div key={state} className="mb-4 break-inside-avoid">
                <h3 className="font-bold">{state}</h3>
                <ul>
                  {schools.map((block) => (
                    <li key={block.id} className="py-1 leading-tight">
                      <Link href={`/block/${block.slug}`} className="link">
                        {block.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function byState(blocks: BlockRow[]) {
  const states = new Map<string, BlockRow[]>();
  for (const block of blocks) {
    const state = STATES[stateOf(block.place)] ?? block.place;
    states.set(state, [...(states.get(state) ?? []), block]);
  }
  return [...states].sort(([a], [b]) => a.localeCompare(b));
}
