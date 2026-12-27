import Link from "next/link";
import { takePostOut } from "@/app/actions/cliques";
import { toAuxTrack, type FeedPost } from "@/lib/data";
import { mediaUrl } from "@/lib/env";
import { timeAgo } from "@/lib/time";
import { ActionButton } from "./action-button";
import { Avatar } from "./avatar";
import { PlayButton } from "./player";
import { CribSongButton, DeletePost } from "./post-buttons";

/** Set on a Clique or block's own page. "leading" lets a Clique's leader take posts out. */
type Here = "visiting" | "leading";

export function Post({
  post,
  viewer,
  here,
}: {
  post: FeedPost;
  viewer: { id: string; song_track_id: string | null } | null;
  here?: Here;
}) {
  const { author, track, clique, block } = post;
  const place = clique
    ? { href: `/clique/${clique.slug}`, name: clique.name }
    : block && { href: `/block/${block.slug}`, name: block.name };
  return (
    <article className="box box-body">
      <header className="flex items-center gap-3">
        <Link href={`/crib/${author.username}`} tabIndex={-1} aria-hidden="true">
          <Avatar person={author} />
        </Link>
        <p className="min-w-0 flex-1 leading-tight">
          <Link href={`/crib/${author.username}`} className="link">
            {author.display_name}
          </Link>
          <span className="block text-sm">
            <time dateTime={post.created_at}>{timeAgo(post.created_at)}</time>
            {place && !here && (
              <>
                {" in "}
                <Link href={place.href} className="link">
                  {place.name}
                </Link>
              </>
            )}
          </span>
        </p>
        {viewer?.id === author.id ? (
          <DeletePost id={post.id} />
        ) : (
          here === "leading" && (
            <ActionButton
              action={takePostOut.bind(null, post.id)}
              label="Take it out"
              confirm="Take this post out of the Clique?"
              quiet
            />
          )
        )}
      </header>

      {post.photo_path && (
        <img
          src={mediaUrl("images", post.photo_path)}
          alt={post.photo_alt || `Photo by ${author.display_name}`}
          loading="lazy"
          className="mt-3 max-h-[36rem] w-full object-contain"
        />
      )}
      {track && (
        <div className="mt-3 flex flex-wrap items-center gap-3 border-y border-current/20 py-3">
          {track.cover_path && (
            <img
              src={mediaUrl("images", track.cover_path)}
              alt=""
              loading="lazy"
              className="size-20 object-cover"
            />
          )}
          <PlayButton track={toAuxTrack(track)} />
          <p className="min-w-32 flex-1">
            <strong className="block text-lg leading-tight">{track.title}</strong>
            {track.artist}
          </p>
          {viewer && (
            <CribSongButton
              song={{ trackId: track.id }}
              current={viewer.song_track_id === track.id}
            />
          )}
        </div>
      )}
      {post.body && <p className="mt-3 max-w-prose whitespace-pre-wrap">{post.body}</p>}
    </article>
  );
}

export function PostList({
  posts,
  viewer,
  empty,
  olderHref,
  here,
}: {
  posts: FeedPost[];
  viewer: React.ComponentProps<typeof Post>["viewer"];
  empty: React.ReactNode;
  olderHref: string | null;
  here?: Here;
}) {
  if (!posts.length) return <div className="box box-body">{empty}</div>;
  return (
    <div className="space-y-4">
      {posts.map((post) => (
        <Post key={post.id} post={post} viewer={viewer} here={here} />
      ))}
      {olderHref && (
        <Link href={olderHref} className="btn btn-quiet">
          Older posts
        </Link>
      )}
    </div>
  );
}
