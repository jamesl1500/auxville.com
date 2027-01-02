import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { CribVideo } from "@/components/crib-video";
import { FriendButton } from "@/components/friend-button";
import { Loading } from "@/components/loading";
import { PersonGrid } from "@/components/person-grid";
import { CribSong, PlayButton } from "@/components/player";
import { BlockLinks, CliqueLinks } from "@/components/places";
import { PostList } from "@/components/post";
import { CribSongButton } from "@/components/post-buttons";
import { cursor } from "@/lib/cursor";
import {
  countFriends,
  getCrib,
  getCribPosts,
  getFriendStates,
  getTopFriends,
  getViewer,
  PAGE_SIZE,
  toAuxTrack,
} from "@/lib/data";
import { mediaUrl } from "@/lib/env";
import { getCliquesOf, getRepped } from "@/lib/places";
import { parseTheme, themeStyle } from "@/lib/theme";

export async function generateMetadata({
  params,
}: PageProps<"/crib/[username]">): Promise<Metadata> {
  const crib = await getCrib((await params).username);
  if (!crib) return { title: "Nobody lives here" };
  return {
    title: `${crib.display_name}’s crib`,
    description: crib.headline || `${crib.display_name} (@${crib.username}) on Auxville.`,
  };
}

export default function CribPage(props: PageProps<"/crib/[username]">) {
  return (
    <Suspense fallback={<Loading />}>
      <CribContent {...props} />
    </Suspense>
  );
}

async function CribContent({ params, searchParams }: PageProps<"/crib/[username]">) {
  const [{ username }, query] = await Promise.all([params, searchParams]);
  const crib = await getCrib(username);
  if (!crib) notFound();

  const [viewer, topFriends, friendCount, posts, blocks, cliques] = await Promise.all([
    getViewer(),
    getTopFriends(crib.id),
    countFriends(crib.id),
    getCribPosts(crib.id, cursor(query.before)),
    getRepped(crib.id),
    getCliquesOf(crib.id),
  ]);
  const mine = viewer?.id === crib.id;
  const friendState =
    viewer && !mine ? ((await getFriendStates(viewer.id)).get(crib.id) ?? "none") : null;
  const theme = parseTheme(crib.theme);
  const song = crib.song && toAuxTrack(crib.song);
  const name = crib.display_name;
  const likes = [
    ["Music", crib.likes_music],
    ["Movies and shows", crib.likes_movies],
    ["Heroes", crib.likes_heroes],
  ].filter(([, value]) => value);

  return (
    <div
      className="flex-1"
      style={themeStyle(theme, theme.image && mediaUrl("images", theme.image))}
    >
      {song && !mine && <CribSong track={song} />}
      <div className="shell grid items-start gap-4 md:grid-cols-[19rem_1fr]">
        <div className="space-y-4">
          <section className="box">
            <h1 className="box-title text-2xl">{name}</h1>
            <div className="box-body">
              <Avatar person={crib} className="w-full" />
              {crib.headline && <p className="mt-3 text-lg font-semibold">“{crib.headline}”</p>}
              <dl className="mt-3 space-y-1">
                <Detail label="Mood" value={crib.mood} />
                <Detail label="City" value={crib.city} />
                <Detail label="Username" value={`@${crib.username}`} />
              </dl>
            </div>
          </section>

          {song && (
            <section className="box">
              <h2 className="box-title">Crib song</h2>
              <div className="box-body flex items-center gap-3">
                <PlayButton track={song} />
                <p className="min-w-0">
                  <strong className="block leading-tight">{song.title}</strong>
                  {song.artist}
                </p>
              </div>
            </section>
          )}
          {mine && !song && !crib.song_youtube_id && (
            <section className="box">
              <h2 className="box-title">Crib song</h2>
              <p className="box-body">
                It’s quiet in here.{" "}
                <Link href="/edit#song" className="link">
                  Pick a song
                </Link>
              </p>
            </section>
          )}

          {likes.length > 0 && (
            <section className="box">
              <h2 className="box-title">What {name} is into</h2>
              <dl className="box-body space-y-3">
                {likes.map(([label, value]) => (
                  <div key={label}>
                    <dt className="font-bold">{label}</dt>
                    <dd className="whitespace-pre-wrap">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {blocks.length > 0 && (
            <section className="box">
              <h2 className="box-title">{name} reps</h2>
              <BlockLinks blocks={blocks} />
            </section>
          )}

          {cliques.length > 0 && (
            <section className="box">
              <h2 className="box-title">{name}’s Cliques</h2>
              <CliqueLinks cliques={cliques} />
            </section>
          )}
        </div>

        <div className="min-w-0 space-y-4">
          {mine ? (
            <section className="box box-body flex flex-wrap items-center gap-2">
              <p className="mr-auto font-bold">This is your crib.</p>
              <Link href="/edit" className="btn btn-small">
                Edit
              </Link>
              <Link href="/paint-shop" className="btn btn-small">
                Paint
              </Link>
              <Link href="/top-8" className="btn btn-small">
                Top 8
              </Link>
            </section>
          ) : (
            <section className="box box-body flex flex-wrap items-center gap-2">
              <p className="mr-auto font-bold">
                {friendState === "friends"
                  ? `You and ${name} are friends.`
                  : friendState === "received"
                    ? `${name} wants to be friends.`
                    : friendState === "sent"
                      ? `You asked to be friends with ${name}.`
                      : `You’re visiting ${name}’s crib.`}
              </p>
              {friendState ? (
                <FriendButton id={crib.id} name={name} state={friendState} />
              ) : (
                <Link href="/signup" className="btn btn-small">
                  Sign up to add {name}
                </Link>
              )}
            </section>
          )}

          {/* Near the top, because YouTube lets it start by itself only while it is on screen. */}
          {crib.song_youtube_id && (
            <section className="box">
              <h2 className="box-title">Crib song</h2>
              <div className="box-body flex flex-wrap items-end gap-3">
                <div className="w-full max-w-[480px]">
                  <CribVideo
                    key={crib.song_youtube_id}
                    videoId={crib.song_youtube_id}
                    title={`${name}’s crib song on YouTube`}
                    autoplay={!mine}
                  />
                </div>
                {viewer && !mine && (
                  <CribSongButton
                    song={{ videoId: crib.song_youtube_id }}
                    current={viewer.song_youtube_id === crib.song_youtube_id}
                  />
                )}
              </div>
            </section>
          )}

          {(crib.about || crib.meet) && (
            <section className="box">
              <h2 className="box-title">About {name}</h2>
              <div className="box-body space-y-4">
                {crib.about && <p className="max-w-prose whitespace-pre-wrap">{crib.about}</p>}
                {crib.meet && (
                  <div>
                    <h3 className="font-bold">Who I’d like to meet</h3>
                    <p className="max-w-prose whitespace-pre-wrap">{crib.meet}</p>
                  </div>
                )}
              </div>
            </section>
          )}

          <section className="box">
            <h2 className="box-title">{name}’s Top 8</h2>
            <div className="box-body space-y-3">
              {topFriends.length > 0 ? (
                <PersonGrid people={topFriends} ranked />
              ) : mine ? (
                <p>
                  Nobody’s made the cut yet.{" "}
                  <Link href="/top-8" className="link">
                    Pick your Top 8
                  </Link>
                </p>
              ) : (
                <p>{name} hasn’t picked a Top 8 yet.</p>
              )}
              <p>
                <Link href={`/crib/${crib.username}/friends`} className="link">
                  See all {friendCount} {friendCount === 1 ? "friend" : "friends"}
                </Link>
              </p>
            </div>
          </section>

          <section aria-label="Posts">
            <PostList
              posts={posts}
              viewer={viewer}
              olderHref={
                posts.length === PAGE_SIZE
                  ? `/crib/${crib.username}?before=${encodeURIComponent(posts[posts.length - 1].created_at)}`
                  : null
              }
              empty={
                query.before ? (
                  <p>That’s everything.</p>
                ) : mine ? (
                  <p>
                    You haven’t posted yet.{" "}
                    <Link href="/home" className="link">
                      Share something
                    </Link>
                  </p>
                ) : (
                  <p>{name} hasn’t posted yet.</p>
                )
              }
            />
          </section>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="flex gap-2">
      <dt className="font-bold">{label}</dt>
      <dd className="min-w-0">{value}</dd>
    </div>
  );
}
