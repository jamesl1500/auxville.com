import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { CliqueCard, SearchForm } from "@/components/places";
import { getViewer } from "@/lib/data";
import { countWaiting, findCliques, getCliquesOf } from "@/lib/places";

export const metadata: Metadata = { title: "Cliques" };

export default function CliquesPage(props: PageProps<"/cliques">) {
  return (
    <Suspense fallback={<Loading />}>
      <CliquesContent {...props} />
    </Suspense>
  );
}

async function CliquesContent({ searchParams }: PageProps<"/cliques">) {
  const { q } = await searchParams;
  const search = typeof q === "string" ? q.slice(0, 60) : "";
  const [viewer, found] = await Promise.all([getViewer(), findCliques(search)]);
  const mine = viewer ? await getCliquesOf(viewer.id) : [];
  const waiting = viewer ? await countWaiting(viewer.id) : {};
  const showMine = !search && mine.length > 0;
  const others = showMine ? found.filter(({ id }) => !mine.some((own) => own.id === id)) : found;

  return (
    <div className="shell space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-bubble text-3xl">Cliques</h1>
        <Link href={viewer ? "/cliques/new" : "/signup"} className="btn">
          Start a Clique
        </Link>
      </div>
      <SearchForm action="/cliques" search={search} label="Name or topic" />

      {showMine && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">Your Cliques</h2>
          <ul className="grid gap-4 md:grid-cols-2">
            {mine.map((clique) => (
              <CliqueCard key={clique.id} clique={clique} waiting={waiting[clique.id]} />
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-xl font-bold">{search ? `Matches for “${search}”` : "Find yours"}</h2>
        {others.length > 0 ? (
          <ul className="grid gap-4 md:grid-cols-2">
            {others.map((clique) => (
              <CliqueCard key={clique.id} clique={clique} />
            ))}
          </ul>
        ) : (
          <p className="box box-body">
            {search
              ? "No Cliques match that. You could start one."
              : showMine
                ? "You’re in every Clique there is."
                : "No Cliques yet. Start the first one."}
          </p>
        )}
      </section>
    </div>
  );
}
