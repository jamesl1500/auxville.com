import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { Composer } from "@/components/composer";
import { Loading } from "@/components/loading";
import { BlockLinks, CliqueLinks } from "@/components/places";
import { PostList } from "@/components/post";
import { getFeed, PAGE_SIZE, requireViewer } from "@/lib/data";
import { cursor } from "@/lib/cursor";
import { countWaiting, getCliquesOf, getRepped } from "@/lib/places";

export const metadata: Metadata = { title: "Home" };

export default function HomePage(props: PageProps<"/home">) {
  return (
    <Suspense fallback={<Loading />}>
      <HomeContent {...props} />
    </Suspense>
  );
}

async function HomeContent({ searchParams }: PageProps<"/home">) {
  const viewer = await requireViewer();
  const params = await searchParams;
  const scope = params.feed === "friends" || params.feed === "places" ? params.feed : "everybody";
  const [posts, blocks, cliques, waiting] = await Promise.all([
    getFeed(scope, cursor(params.before)),
    getRepped(viewer.id),
    getCliquesOf(viewer.id),
    countWaiting(viewer.id),
  ]);
  const older =
    posts.length === PAGE_SIZE
      ? `/home?feed=${scope}&before=${encodeURIComponent(posts[posts.length - 1].created_at)}`
      : null;

  return (
    <div className="shell grid items-start gap-6 md:grid-cols-[1fr_16rem]">
      <div className="space-y-4">
        <h1 className="sr-only">Home</h1>
        <Composer artist={viewer.display_name} />
        <nav aria-label="Feed" className="flex flex-wrap gap-1">
          <Link
            href="/home"
            className="tab"
            aria-current={scope === "everybody" ? "page" : undefined}
          >
            Everybody
          </Link>
          <Link
            href="/home?feed=friends"
            className="tab"
            aria-current={scope === "friends" ? "page" : undefined}
          >
            Friends
          </Link>
          <Link
            href="/home?feed=places"
            className="tab"
            aria-current={scope === "places" ? "page" : undefined}
          >
            Cliques and blocks
          </Link>
        </nav>
        <PostList
          posts={posts}
          viewer={viewer}
          olderHref={older}
          empty={
            params.before ? (
              <p>That’s everything.</p>
            ) : scope === "friends" ? (
              <p>
                Nothing from your friends yet.{" "}
                <Link href="/neighbors" className="link">
                  Find neighbors to add
                </Link>
              </p>
            ) : scope === "places" ? (
              <p>
                Nothing here yet.{" "}
                <Link href="/cliques" className="link">
                  Find a Clique
                </Link>{" "}
                or{" "}
                <Link href="/blocks" className="link">
                  rep your block
                </Link>
              </p>
            ) : (
              <p>It’s quiet. Post something and take the aux.</p>
            )
          }
        />
      </div>
      <aside className="order-first space-y-4 md:order-none">
        <section className="box">
          <h2 className="box-title">{viewer.display_name}</h2>
          <div className="box-body flex gap-3 md:block">
            <Avatar person={viewer} className="w-20 md:w-full" />
            <ul className="space-y-1 md:mt-3">
              <li>
                <Link href={`/crib/${viewer.username}`} className="link">
                  See my crib
                </Link>
              </li>
              <li>
                <Link href="/edit" className="link">
                  Edit my crib
                </Link>
              </li>
              <li>
                <Link href="/top-8" className="link">
                  Set my Top 8
                </Link>
              </li>
            </ul>
          </div>
        </section>
        <section className="box hidden md:block">
          <h2 className="box-title">My blocks</h2>
          {blocks.length ? (
            <BlockLinks blocks={blocks} />
          ) : (
            <p className="box-body">
              <Link href="/blocks" className="link">
                Rep your city or campus
              </Link>
            </p>
          )}
        </section>
        <section className="box hidden md:block">
          <h2 className="box-title">My Cliques</h2>
          {cliques.length ? (
            <CliqueLinks cliques={cliques} waiting={waiting} />
          ) : (
            <p className="box-body">
              <Link href="/cliques" className="link">
                Find your people
              </Link>
            </p>
          )}
        </section>
      </aside>
    </div>
  );
}
