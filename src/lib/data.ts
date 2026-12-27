import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "./supabase/server";
import type { Tables } from "./supabase/database.types";
import type { AuxTrack } from "./types";
import { mediaUrl } from "./env";

export const PAGE_SIZE = 20;

export const PERSON = "id, username, display_name, avatar_path";
const TRACK = `id, title, artist, audio_path, cover_path, owner_id,
  owner:profiles!tracks_owner_id_fkey(username, display_name)`;
export const POST = `*, author:profiles!posts_author_id_fkey(${PERSON}), track:tracks!posts_track_id_fkey(${TRACK}),
  clique:cliques!posts_clique_id_fkey(slug, name), block:blocks!posts_block_id_fkey(slug, name)`;

export type Person = Pick<Tables<"profiles">, "id" | "username" | "display_name" | "avatar_path">;

/** Throws on a query error, so a failed read never looks like an empty page. */
export function must<T>({ data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(error.message);
  return data as NonNullable<T>;
}

export const getViewer = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", data.claims.sub)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return profile;
});

export async function requireViewer() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  return viewer;
}

type TrackRow = Pick<Tables<"tracks">, "id" | "title" | "artist" | "audio_path" | "cover_path"> & {
  owner: { username: string; display_name: string };
};

export const toAuxTrack = (track: TrackRow): AuxTrack => ({
  id: track.id,
  title: track.title,
  artist: track.artist,
  src: mediaUrl("audio", track.audio_path),
  cover: track.cover_path && mediaUrl("images", track.cover_path),
  owner: { username: track.owner.username, name: track.owner.display_name },
});

export async function getFeed(scope: "friends" | "places" | "everybody", before?: string) {
  const supabase = await createClient();
  if (scope !== "everybody") {
    return must(
      await supabase
        .rpc(scope === "friends" ? "friends_feed" : "places_feed", { before, max_rows: PAGE_SIZE })
        .select(POST)
        .order("created_at", { ascending: false }),
    );
  }
  let query = supabase
    .from("posts")
    .select(POST)
    .order("created_at", { ascending: false })
    .limit(PAGE_SIZE);
  if (before) query = query.lt("created_at", before);
  return must(await query);
}
export type FeedPost = Awaited<ReturnType<typeof getFeed>>[number];

export const getCrib = cache(async (username: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select(`*, song:tracks!profiles_song_track_id_fkey(${TRACK})`)
    .eq("username", username.toLowerCase())
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
});

export async function getCribPosts(id: string, before?: string) {
  const supabase = await createClient();
  let query = supabase
    .from("posts")
    .select(POST)
    .eq("author_id", id)
    .order("created_at", { ascending: false })
    .limit(PAGE_SIZE);
  if (before) query = query.lt("created_at", before);
  return must(await query);
}

export async function getTopFriends(id: string): Promise<Person[]> {
  const supabase = await createClient();
  const rows = must(
    await supabase
      .from("top_friends")
      .select(`position, friend:profiles!top_friends_friend_id_fkey(${PERSON})`)
      .eq("owner_id", id)
      .order("position"),
  );
  return rows.map((row) => row.friend);
}

export async function getFriends(id: string): Promise<Person[]> {
  const supabase = await createClient();
  const rows = must(
    await supabase
      .from("friendships")
      .select(
        `requester_id,
         requester:profiles!friendships_requester_id_fkey(${PERSON}),
         addressee:profiles!friendships_addressee_id_fkey(${PERSON})`,
      )
      .eq("status", "accepted")
      .or(`requester_id.eq.${id},addressee_id.eq.${id}`)
      .order("created_at", { ascending: false }),
  );
  return rows.map((row) => (row.requester_id === id ? row.addressee : row.requester));
}

export async function countFriends(id: string) {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("friendships")
    .select("*", { count: "exact", head: true })
    .eq("status", "accepted")
    .or(`requester_id.eq.${id},addressee_id.eq.${id}`);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export type FriendState = "none" | "sent" | "received" | "friends";

/** The viewer's own friendships and requests, keyed by the other person's id. */
export const getFriendStates = cache(async (viewerId: string) => {
  const supabase = await createClient();
  const rows = must(
    await supabase
      .from("friendships")
      .select("requester_id, addressee_id, status")
      .or(`requester_id.eq.${viewerId},addressee_id.eq.${viewerId}`),
  );
  return new Map<string, FriendState>(
    rows.map((row) => {
      const sent = row.requester_id === viewerId;
      const state = row.status === "accepted" ? "friends" : sent ? "sent" : "received";
      return [sent ? row.addressee_id : row.requester_id, state];
    }),
  );
});

export async function getRequests(viewerId: string): Promise<Person[]> {
  const supabase = await createClient();
  const rows = must(
    await supabase
      .from("friendships")
      .select(`requester:profiles!friendships_requester_id_fkey(${PERSON})`)
      .eq("addressee_id", viewerId)
      .eq("status", "pending")
      .order("created_at", { ascending: false }),
  );
  return rows.map((row) => row.requester);
}

export async function findNeighbors(search: string) {
  const supabase = await createClient();
  let query = supabase
    .from("profiles")
    .select(`${PERSON}, headline, city`)
    .order("created_at", { ascending: false })
    .limit(48);
  // Keep only letters, numbers, spaces and _ so the text can't add its own filters.
  const term = search.replace(/[^\p{L}\p{N}_ ]/gu, "").trim();
  if (term)
    query = query.or(`username.ilike.%${term}%,display_name.ilike.%${term}%,city.ilike.%${term}%`);
  return must(await query);
}

export async function getOwnTracks(id: string) {
  const supabase = await createClient();
  return must(
    await supabase
      .from("tracks")
      .select("id, title, artist")
      .eq("owner_id", id)
      .order("created_at", { ascending: false }),
  );
}
