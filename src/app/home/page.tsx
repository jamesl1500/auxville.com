import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { Composer } from "@/components/composer";
import { PostList } from "@/components/post";
import { getFeed, PAGE_SIZE, requireViewer } from "@/lib/data";
import { cursor } from "@/lib/cursor";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage({ searchParams }: PageProps<"/home">) {
  const viewer = await requireViewer();
  const params = await searchParams;
  const scope = params.feed === "friends" ? "friends" : "everybody";
  const posts = await getFeed(scope, cursor(params.before));
  const older =
    posts.length === PAGE_SIZE
      ? `/home?feed=${scope}&before=${encodeURIComponent(posts[posts.length - 1].created_at)}`
      : null;

  return (
    <div className="shell grid items-start gap-6 md:grid-cols-[1fr_16rem]">
      <div className="space-y-4">
        <h1 className="sr-only">Home</h1>
        <Composer artist={viewer.display_name} />
        <nav aria-label="Feed" className="flex gap-1">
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
            ) : (
              <p>It’s quiet. Post something and take the aux.</p>
            )
          }
        />
      </div>
      <aside className="box order-first md:order-none">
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
      </aside>
    </div>
  );
}
