import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { joinClique, leaveClique } from "@/app/actions/cliques";
import { ActionButton } from "@/components/action-button";
import { Avatar } from "@/components/avatar";
import { Composer } from "@/components/composer";
import { Loading } from "@/components/loading";
import { PersonGrid } from "@/components/person-grid";
import { asPerson, count } from "@/components/places";
import { PostList } from "@/components/post";
import { cursor } from "@/lib/cursor";
import { getViewer, PAGE_SIZE } from "@/lib/data";
import { mediaUrl } from "@/lib/env";
import { countWaiting, getClique, getMembers, getMembership, getPlacePosts } from "@/lib/places";
import { parseTheme, themeStyle } from "@/lib/theme";

export async function generateMetadata({ params }: PageProps<"/clique/[slug]">): Promise<Metadata> {
  const clique = await getClique((await params).slug);
  if (!clique) return { title: "No Clique here" };
  return {
    title: clique.name,
    description: clique.about || `${clique.name}, a Clique on Auxville.`,
  };
}

export default function CliquePage(props: PageProps<"/clique/[slug]">) {
  return (
    <Suspense fallback={<Loading />}>
      <CliqueContent {...props} />
    </Suspense>
  );
}

async function CliqueContent({ params, searchParams }: PageProps<"/clique/[slug]">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const clique = await getClique(slug);
  if (!clique) notFound();

  const [viewer, members, posts] = await Promise.all([
    getViewer(),
    getMembers(clique.id, "member", 8),
    getPlacePosts({ clique_id: clique.id }, cursor(query.before)),
  ]);
  const leading = viewer?.id === clique.owner_id;
  const status = viewer && (await getMembership(clique.id, viewer.id));
  const waiting = leading ? ((await countWaiting(viewer.id))[clique.id] ?? 0) : 0;
  const theme = parseTheme(clique.theme);
  const ask = clique.join_mode === "ask";

  return (
    <div
      className="flex-1"
      style={themeStyle(theme, theme.image && mediaUrl("images", theme.image))}
    >
      <div className="shell grid items-start gap-4 md:grid-cols-[19rem_1fr]">
        <div className="space-y-4">
          <section className="box">
            <h1 className="box-title text-2xl">{clique.name}</h1>
            <div className="box-body space-y-3">
              <Avatar person={asPerson(clique)} className="w-full max-md:w-32" />
              {clique.about && <p className="whitespace-pre-wrap">{clique.about}</p>}
              <dl className="space-y-1">
                <div className="flex gap-2">
                  <dt className="font-bold">Leader</dt>
                  <dd className="min-w-0">
                    <Link href={`/crib/${clique.owner.username}`} className="link">
                      {clique.owner.display_name}
                    </Link>
                  </dd>
                </div>
                {clique.block && (
                  <div className="flex gap-2">
                    <dt className="font-bold">Block</dt>
                    <dd className="min-w-0">
                      <Link href={`/block/${clique.block.slug}`} className="link">
                        {clique.block.name}
                      </Link>
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </section>
          <section className="box max-md:hidden">
            <h2 className="box-title">Members</h2>
            <div className="box-body space-y-3">
              <PersonGrid people={members} columns="grid-cols-2" />
              <Link href={`/clique/${clique.slug}/members`} className="link block">
                See {count(clique.member_count, "member", "members")}
              </Link>
            </div>
          </section>
        </div>

        <div className="min-w-0 space-y-4">
          <section className="box box-body flex flex-wrap items-center gap-2">
            <p className="mr-auto font-bold">
              {leading
                ? "You run this Clique."
                : status === "member"
                  ? "You’re in this Clique."
                  : status === "pending"
                    ? `You asked to join. ${clique.owner.display_name} has to let you in.`
                    : status === "removed"
                      ? "You were removed from this Clique."
                      : ask
                        ? "You need the leader’s OK to join."
                        : "Anybody can join."}
            </p>
            {leading ? (
              <>
                <Link href={`/clique/${clique.slug}/edit`} className="btn btn-small">
                  Run it
                </Link>
                <Link href={`/clique/${clique.slug}/paint`} className="btn btn-small">
                  Paint
                </Link>
              </>
            ) : !viewer ? (
              <Link href="/signup" className="btn btn-small">
                Sign up to join
              </Link>
            ) : status === "member" ? (
              <ActionButton
                action={leaveClique.bind(null, clique.id)}
                label="Leave"
                confirm="Leave this Clique?"
                quiet
              />
            ) : status === "pending" ? (
              <ActionButton
                action={leaveClique.bind(null, clique.id)}
                label="Cancel request"
                quiet
              />
            ) : status === null ? (
              <ActionButton
                action={joinClique.bind(null, clique.id)}
                label={ask ? "Ask to join" : "Join"}
              />
            ) : null}
            <Link href={`/clique/${clique.slug}/members`} className="link w-full md:hidden">
              See {count(clique.member_count, "member", "members")}
            </Link>
          </section>

          {waiting > 0 && (
            <section className="box box-body">
              <Link href={`/clique/${clique.slug}/edit#requests`} className="link">
                {count(waiting, "person is", "people are")} waiting to get in
              </Link>
            </section>
          )}

          {viewer && status === "member" && (
            <Composer
              artist={viewer.display_name}
              place={{ clique_id: clique.id }}
              title={`Share with ${clique.name}`}
            />
          )}

          <section aria-label="Posts">
            <PostList
              posts={posts}
              viewer={viewer}
              here={leading ? "leading" : "visiting"}
              olderHref={
                posts.length === PAGE_SIZE
                  ? `/clique/${clique.slug}?before=${encodeURIComponent(posts[posts.length - 1].created_at)}`
                  : null
              }
              empty={
                <p>
                  {query.before
                    ? "That’s everything."
                    : status === "member"
                      ? "Nothing here yet. Post something and take the aux."
                      : "Nobody has posted here yet."}
                </p>
              }
            />
          </section>
        </div>
      </div>
    </div>
  );
}
