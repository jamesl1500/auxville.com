"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireViewer } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { parseTheme } from "@/lib/theme";
import type { FormState } from "@/lib/types";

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
      song_track_id: value("song_track_id") || null,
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

export async function setCribSong(trackId: string): Promise<FormState> {
  const viewer = await requireViewer();
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ song_track_id: trackId })
    .eq("id", viewer.id);
  if (error) return { error: "That song didn't save. Try again." };
  refresh();
  return { notice: "Playing on your crib." };
}

export async function saveTopFriends(ids: string[]): Promise<FormState> {
  await requireViewer();
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_top_friends", { friend_ids: ids.slice(0, 8) });
  if (error) return { error: "Your Top 8 didn't save. Reload the page and try again." };
  refresh();
  return { notice: "Top 8 saved." };
}
