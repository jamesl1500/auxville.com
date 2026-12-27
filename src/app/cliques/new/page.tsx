import type { Metadata } from "next";
import { Suspense } from "react";
import { startClique } from "@/app/actions/cliques";
import { CliqueFields } from "@/components/clique-fields";
import { ActionForm } from "@/components/form";
import { Loading } from "@/components/loading";
import { requireViewer } from "@/lib/data";
import { getBlocks } from "@/lib/places";
import { PRESETS } from "@/lib/theme";

export const metadata: Metadata = { title: "Start a Clique" };

export default function NewCliquePage(props: PageProps<"/cliques/new">) {
  return (
    <Suspense fallback={<Loading />}>
      <NewCliqueContent {...props} />
    </Suspense>
  );
}

async function NewCliqueContent({ searchParams }: PageProps<"/cliques/new">) {
  const [, blocks, { block }] = await Promise.all([requireViewer(), getBlocks(), searchParams]);
  const home = blocks.find(({ slug }) => slug === block)?.id ?? null;
  return (
    <div className="shell max-w-3xl space-y-4">
      <h1 className="font-bubble text-3xl">Start a Clique</h1>
      <section className="box box-body">
        <ActionForm action={startClique} submit="Start it">
          <CliqueFields
            blocks={blocks}
            clique={{ name: "", about: "", join_mode: "open", block_id: home }}
          />
          <div>
            <label htmlFor="paint" className="label">
              Paint
            </label>
            <select id="paint" name="paint" className="field" aria-describedby="paint-hint">
              {Object.entries(PRESETS).map(([id, { name, note }]) => (
                <option key={id} value={id}>
                  {name}: {note}
                </option>
              ))}
            </select>
            <p id="paint-hint" className="hint">
              You can mix your own colors after it’s started.
            </p>
          </div>
        </ActionForm>
      </section>
    </div>
  );
}
