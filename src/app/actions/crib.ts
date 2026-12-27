"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireViewer } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { parseTheme } from "@/lib/theme";
import type { FormState, FoundSong, SongChoice } from "@/lib/types";
import { parseLink } from "@/lib/youtube";
import { searchSongs, videoProblem } from "@/lib/youtube-api";

const FIELDS = [
  "headline",
  "mood",
  "city",
  "about",
  "meet",
  "likes_music",
  "likes_movies",
  "likes_heroes",
] as const;

export async function saveCrib(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireViewer();
  const value = (key: string) =>
    String(form.get(key) ?? "")
      .replaceAll("\r\n", "\n")
      .trim();
  const displayName = value("display_name");
  if (!displayName) return { error: "Your crib needs a name on it." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: displayName,
      ...Object.fromEntries(FIELDS.map((key) => [key, value(key)])),
    })
    .eq("id", viewer.id);
  if (error) return { error: `Your changes didn't save: ${error.message}` };
  redirect(`/crib/${viewer.username}`);
}

export async function saveAvatar(path: string): Promise<FormState> {
  const viewer = await requireViewer();
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ avatar_path: path })
    .eq("id", viewer.id);
  if (error) return { error: "Your photo didn't save. Try again." };
  if (viewer.avatar_path) await supabase.storage.from("images").remove([viewer.avatar_path]);
  refresh();
  return { notice: "Photo saved." };
}

export async function saveTheme(input: unknown): Promise<FormState> {
  const viewer = await requireViewer();
  const theme = parseTheme(input);
  if (theme.image && !theme.image.startsWith(`${viewer.id}/`)) theme.image = null;

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ theme }).eq("id", viewer.id);
  if (error) return { error: "Your paint didn't save. Try again." };

  const previous = parseTheme(viewer.theme).image;
  if (previous && previous !== theme.image) {
    await supabase.storage.from("images").remove([previous]);
  }
  refresh();
  return { notice: "Saved." };
}

/** Puts a song on the viewer's crib, or takes it off. A crib has one song at a time. */
export async function setCribSong(choice: SongChoice | null): Promise<FormState> {
  const viewer = await requireViewer();
  const trackId = choice && "trackId" in choice ? choice.trackId : null;
  const videoId = choice && "videoId" in choice ? choice.videoId : null;
  if (videoId) {
    const problem = await videoProblem(videoId);
    if (problem) return { error: problem };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ song_track_id: trackId, song_youtube_id: videoId })
    .eq("id", viewer.id);
  if (error) return { error: "That song didn't save. Try again." };
  refresh();
  return { notice: choice ? "Playing on your crib." : "Your crib is quiet now." };
}

/** Takes what the neighbor typed: a YouTube link goes on their crib, and words are searched for. */
export async function findSong(
  input: string,
): Promise<NonNullable<FormState> & { songs?: FoundSong[] }> {
  await requireViewer();
  const text = String(input).trim().slice(0, 300);
  if (!text) return { error: "Type a song or paste a link first." };
  const link = parseLink(text);
  if (!link) return searchSongs(text);
  if (!link.videoId) {
    return {
      error: "That isn't a link to a YouTube video. Open the song on YouTube and copy its link.",
    };
  }
  return (await setCribSong({ videoId: link.videoId })) ?? {};
}

export async function saveTopFriends(ids: string[]): Promise<FormState> {
  await requireViewer();
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_top_friends", { friend_ids: ids.slice(0, 8) });
  if (error) return { error: "Your Top 8 didn't save. Reload the page and try again." };
  refresh();
  return { notice: "Top 8 saved." };
}
