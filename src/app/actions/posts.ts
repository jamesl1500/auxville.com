"use server";

import { refresh } from "next/cache";
import { requireViewer } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { FormState, PostPlace } from "@/lib/types";

export type NewPost =
  | { kind: "words"; body: string }
  | { kind: "photo"; body: string; photoPath: string; photoAlt: string }
  | {
      kind: "track";
      body: string;
      title: string;
      artist: string;
      audioPath: string;
      coverPath?: string;
    };

const FAILED = { error: "Your post didn't go up. Try again." };

export async function createPost(post: NewPost, place?: PostPlace): Promise<FormState> {
  await requireViewer();
  const supabase = await createClient();
  const body = post.body.trim();
  const where = {
    clique_id: place && "clique_id" in place ? place.clique_id : null,
    block_id: place && "block_id" in place ? place.block_id : null,
  };

  if (post.kind === "words") {
    const { error } = await supabase.from("posts").insert({ ...where, kind: "words", body });
    if (error) return FAILED;
  } else if (post.kind === "photo") {
    const { error } = await supabase.from("posts").insert({
      ...where,
      kind: "photo",
      body,
      photo_path: post.photoPath,
      photo_alt: post.photoAlt.trim(),
    });
    if (error) return FAILED;
  } else {
    const { data: track, error } = await supabase
      .from("tracks")
      .insert({
        title: post.title.trim(),
        artist: post.artist.trim(),
        audio_path: post.audioPath,
        cover_path: post.coverPath ?? null,
      })
      .select("id")
      .single();
    if (error) return FAILED;
    const { error: postError } = await supabase
      .from("posts")
      .insert({ ...where, kind: "track", body, track_id: track.id });
    if (postError) {
      await supabase.from("tracks").delete().eq("id", track.id);
      return FAILED;
    }
  }
  refresh();
  return { notice: "Posted." };
}

export async function deletePost(id: string): Promise<FormState> {
  const viewer = await requireViewer();
  const supabase = await createClient();
  const { data: post, error } = await supabase
    .from("posts")
    .select("photo_path, track:tracks!posts_track_id_fkey(id, audio_path, cover_path)")
    .eq("id", id)
    .eq("author_id", viewer.id)
    .maybeSingle();
  if (error) return { error: "That post didn't delete. Try again." };
  if (post) {
    // Deleting a track deletes its post too, and takes it off any crib playing it.
    const { error: deleteError } = post.track
      ? await supabase.from("tracks").delete().eq("id", post.track.id)
      : await supabase.from("posts").delete().eq("id", id);
    if (deleteError) return { error: "That post didn't delete. Try again." };

    const images = [post.photo_path, post.track?.cover_path].filter((path) => path != null);
    if (images.length) await supabase.storage.from("images").remove(images);
    if (post.track) await supabase.storage.from("audio").remove([post.track.audio_path]);
  }
  refresh();
  return null;
}
