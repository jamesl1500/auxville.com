import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { PersonGrid } from "@/components/person-grid";
import { getClique, getMembers } from "@/lib/places";

export const metadata: Metadata = { title: "Clique members" };

export default function CliqueMembersPage(props: PageProps<"/clique/[slug]/members">) {
  return (
    <Suspense fallback={<Loading />}>
      <CliqueMembersContent {...props} />
    </Suspense>
  );
}

async function CliqueMembersContent({ params }: PageProps<"/clique/[slug]/members">) {
  const clique = await getClique((await params).slug);
  if (!clique) notFound();
  const members = await getMembers(clique.id, "member");
  return (
    <div className="shell space-y-4">
      <Link href={`/clique/${clique.slug}`} className="link">
        Back to {clique.name}
      </Link>
      <section className="box">
        <h1 className="box-title text-xl">Who’s in {clique.name}</h1>
        <div className="box-body">
          <PersonGrid people={members} />
        </div>
      </section>
    </div>
  );
}
