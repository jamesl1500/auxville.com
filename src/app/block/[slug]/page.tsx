import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { leaveBlock, repBlock } from "@/app/actions/blocks";
import { ActionButton } from "@/components/action-button";
import { Composer } from "@/components/composer";
import { Loading } from "@/components/loading";
import { PersonGrid } from "@/components/person-grid";
import { count } from "@/components/places";
import { PostList } from "@/components/post";
import { cursor } from "@/lib/cursor";
import { getViewer, PAGE_SIZE } from "@/lib/data";
import { getBlock, getBlockCliques, getPlacePosts, getRepped, getReps } from "@/lib/places";
import { PRESETS, themeStyle } from "@/lib/theme";

export async function generateMetadata({ params }: PageProps<"/block/[slug]">): Promise<Metadata> {
  const block = await getBlock((await params).slug);
  if (!block) return { title: "No block here" };
  return { title: block.name, description: `Neighbors, Cliques and posts from ${block.name}.` };
}

export default function BlockPage(props: PageProps<"/block/[slug]">) {
  return (
    <Suspense fallback={<Loading />}>
      <BlockContent {...props} />
    </Suspense>
  );
}

async function BlockContent({ params, searchParams }: PageProps<"/block/[slug]">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const block = await getBlock(slug);
  if (!block) notFound();

  const [viewer, reps, cliques, posts] = await Promise.all([
    getViewer(),
    getReps(block.id, 8),
    getBlockCliques(block.id),
    getPlacePosts({ block_id: block.id }, cursor(query.before)),
  ]);
  const repping = viewer
    ? (await getRepped(viewer.id)).some((repped) => repped.id === block.id)
    : false;
  // Campuses wear Homecoming, and cities wear Block Party.
  const { theme } = PRESETS[block.kind === "hbcu" ? "homecoming" : "block-party"];

  return (
    <div className="flex-1" style={themeStyle(theme)}>
      <div className="shell space-y-4">
        <h1 className="sign text-[clamp(1.75rem,6vw,3.25rem)]">{block.name}</h1>
        <section className="box box-body flex flex-wrap items-center gap-2">
          <p className="mr-auto">
            <strong>{block.place}</strong>
            <span className="block">
              {count(block.rep_count, "neighbor reps", "neighbors rep")} this block
            </span>
          </p>
          {!viewer ? (
            <Link href="/signup" className="btn btn-small">
              Sign up to rep it
            </Link>
          ) : repping ? (
            <ActionButton
              action={leaveBlock.bind(null, block.id)}
              label="Stop repping"
              confirm={`Stop repping ${block.name}?`}
              quiet
            />
          ) : (
            <ActionButton action={repBlock.bind(null, block.id)} label="Rep this block" />
          )}
        </section>

        <div className="grid items-start gap-4 md:grid-cols-[1fr_19rem]">
          <div className="min-w-0 space-y-4">
            {viewer && repping && (
              <Composer
                artist={viewer.display_name}
                place={{ block_id: block.id }}
                title="Share with the block"
              />
            )}
            <section aria-label="Posts">
              <PostList
                posts={posts}
                viewer={viewer}
                here="visiting"
                olderHref={
                  posts.length === PAGE_SIZE
                    ? `/block/${block.slug}?before=${encodeURIComponent(posts[posts.length - 1].created_at)}`
                    : null
                }
                empty={
                  <p>
                    {query.before
                      ? "That’s everything."
                      : repping
                        ? "It’s quiet out here. Post something and take the aux."
                        : "It’s quiet out here. Rep this block to post the first thing."}
                  </p>
                }
              />
            </section>
          </div>

          <div className="space-y-4">
            <section className="box">
              <h2 className="box-title">Who reps it</h2>
              <div className="box-body space-y-3">
                {reps.length > 0 ? (
                  <>
                    <PersonGrid people={reps} columns="grid-cols-4 md:grid-cols-2" />
                    <Link href={`/block/${block.slug}/neighbors`} className="link block">
                      See {count(block.rep_count, "neighbor", "neighbors")}
                    </Link>
                  </>
                ) : (
                  <p>Nobody yet. You could be first.</p>
                )}
              </div>
            </section>
            <section className="box">
              <h2 className="box-title">Cliques on this block</h2>
              <div className="box-body space-y-3">
                {cliques.length > 0 && (
                  <ul className="space-y-2">
                    {cliques.map((clique) => (
                      <li key={clique.slug}>
                        <Link href={`/clique/${clique.slug}`} className="link">
                          {clique.name}
                        </Link>
                        <span className="block text-sm">
                          {count(clique.member_count, "member", "members")}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {viewer ? (
                  <Link href={`/cliques/new?block=${block.slug}`} className="link block">
                    Start one here
                  </Link>
                ) : (
                  cliques.length === 0 && <p>None yet.</p>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
