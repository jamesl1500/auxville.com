import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { saveCliqueTheme } from "@/app/actions/cliques";
import { PaintShop } from "@/components/paint-shop";
import { asPerson } from "@/components/places";
import { requireViewer } from "@/lib/data";
import { getClique } from "@/lib/places";
import { parseTheme } from "@/lib/theme";

export const metadata: Metadata = { title: "Paint my Clique" };

export default async function PaintCliquePage({ params }: PageProps<"/clique/[slug]/paint">) {
  const [viewer, clique] = await Promise.all([
    requireViewer(),
    params.then(({ slug }) => getClique(slug)),
  ]);
  if (clique?.owner_id !== viewer.id) notFound();
  return (
    <div className="shell space-y-4">
      <h1 className="font-bubble text-3xl">Paint {clique.name}</h1>
      <PaintShop
        saved={parseTheme(clique.theme)}
        person={{
          ...asPerson(clique),
          headline: "Everybody gets the aux",
          about: clique.about || "What your Clique is about shows up here.",
        }}
        action={saveCliqueTheme.bind(null, clique.id)}
        submit="Paint my Clique"
        link={{ href: `/clique/${clique.slug}`, label: "See my Clique" }}
      />
    </div>
  );
}
