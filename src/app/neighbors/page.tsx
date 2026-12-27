import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { FriendButton } from "@/components/friend-button";
import { Loading } from "@/components/loading";
import { findNeighbors, getFriendStates, getRequests, getViewer } from "@/lib/data";

export const metadata: Metadata = { title: "Neighbors" };

export default function NeighborsPage(props: PageProps<"/neighbors">) {
  return (
    <Suspense fallback={<Loading />}>
      <NeighborsContent {...props} />
    </Suspense>
  );
}

async function NeighborsContent({ searchParams }: PageProps<"/neighbors">) {
  const { q } = await searchParams;
  const search = typeof q === "string" ? q.slice(0, 60) : "";
  const [viewer, neighbors] = await Promise.all([getViewer(), findNeighbors(search)]);
  const [requests, states] = viewer
    ? await Promise.all([getRequests(viewer.id), getFriendStates(viewer.id)])
    : [[], null];

  return (
    <div className="shell space-y-6">
      <h1 className="font-bubble text-3xl">Neighbors</h1>

      {requests.length > 0 && (
        <section className="box">
          <h2 className="box-title">Friend requests</h2>
          <ul className="box-body space-y-3">
            {requests.map((person) => (
              <li key={person.id} className="flex flex-wrap items-center gap-3">
                <Avatar person={person} />
                <Link href={`/crib/${person.username}`} className="link mr-auto">
                  {person.display_name}
                </Link>
                <FriendButton id={person.id} name={person.display_name} state="received" />
              </li>
            ))}
          </ul>
        </section>
      )}

      <form action="/neighbors" role="search" className="flex max-w-lg gap-2">
        <input
          type="search"
          name="q"
          key={search}
          defaultValue={search}
          aria-label="Search by name, username or city"
          placeholder="Name, username or city"
          className="field"
        />
        <button type="submit" className="btn">
          Search
        </button>
      </form>

      <section aria-label={search ? "Search results" : "Newest neighbors"}>
        {neighbors.length === 0 && (
          <p>{search ? `No neighbors match “${search}”.` : "Nobody has moved in yet."}</p>
        )}
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {neighbors.map((person) => (
            <li key={person.id} className="box box-body flex gap-3">
              <Avatar person={person} className="size-20" />
              <div className="min-w-0 flex-1 space-y-1">
                <Link href={`/crib/${person.username}`} className="link block leading-tight">
                  {person.display_name}
                </Link>
                {person.city && <p className="text-sm">{person.city}</p>}
                {person.headline && <p className="line-clamp-2 text-sm">{person.headline}</p>}
                {states && viewer?.id !== person.id && states.get(person.id) !== "friends" && (
                  <FriendButton
                    id={person.id}
                    name={person.display_name}
                    state={states.get(person.id) ?? "none"}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
