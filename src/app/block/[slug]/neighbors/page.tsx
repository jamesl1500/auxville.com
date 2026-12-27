import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { PersonGrid } from "@/components/person-grid";
import { getBlock, getReps } from "@/lib/places";

export const metadata: Metadata = { title: "Neighbors on the block" };

export default function BlockNeighborsPage(props: PageProps<"/block/[slug]/neighbors">) {
  return (
    <Suspense fallback={<Loading />}>
      <BlockNeighborsContent {...props} />
    </Suspense>
  );
}

async function BlockNeighborsContent({ params }: PageProps<"/block/[slug]/neighbors">) {
  const block = await getBlock((await params).slug);
  if (!block) notFound();
  const reps = await getReps(block.id, 500);
  return (
    <div className="shell space-y-4">
      <Link href={`/block/${block.slug}`} className="link">
        Back to {block.name}
      </Link>
      <section className="box">
        <h1 className="box-title text-xl">Who reps {block.name}</h1>
        <div className="box-body">
          {reps.length > 0 ? <PersonGrid people={reps} /> : <p>Nobody yet.</p>}
        </div>
      </section>
    </div>
  );
}
