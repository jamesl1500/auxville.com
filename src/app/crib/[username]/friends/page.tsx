import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { PersonGrid } from "@/components/person-grid";
import { getCrib, getFriends } from "@/lib/data";

export const metadata: Metadata = { title: "Friends" };

export default function FriendsPage(props: PageProps<"/crib/[username]/friends">) {
  return (
    <Suspense fallback={<Loading />}>
      <FriendsContent {...props} />
    </Suspense>
  );
}

async function FriendsContent({ params }: PageProps<"/crib/[username]/friends">) {
  const crib = await getCrib((await params).username);
  if (!crib) notFound();
  const friends = await getFriends(crib.id);
  return (
    <div className="shell space-y-4">
      <Link href={`/crib/${crib.username}`} className="link">
        Back to {crib.display_name}’s crib
      </Link>
      <section className="box">
        <h1 className="box-title text-xl">{crib.display_name}’s friends</h1>
        <div className="box-body">
          {friends.length ? <PersonGrid people={friends} /> : <p>No friends added yet.</p>}
        </div>
      </section>
    </div>
  );
}
