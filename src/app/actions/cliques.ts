"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireViewer } from "@/lib/data";
import { slugify } from "@/lib/slug";
import { createClient } from "@/lib/supabase/server";
import { parseTheme, PRESETS } from "@/lib/theme";
import type { FormState } from "@/lib/types";

const FAILED = { error: "That didn't go through. Try again." };

// Row level security decides who may do each of these. A change it blocks touches no rows,
// so actions that need to know ask for the changed row back.

function readForm(form: FormData) {
  const value = (key: string) =>
    String(form.get(key) ?? "")
      .replaceAll("\r\n", "\n")
      .trim();
  return {
    name: value("name"),
    about: value("about"),
    join_mode: value("join_mode") === "ask" ? "ask" : "open",
    block_id: value("block_id") || null,
  };
}

export async function startClique(_: FormState, form: FormData): Promise<FormState> {
  await requireViewer();
  const fields = readForm(form);
  if (!fields.name) return { error: "Your Clique needs a name." };
  const paint = String(form.get("paint"));
  const theme = Object.hasOwn(PRESETS, paint)
    ? PRESETS[paint as keyof typeof PRESETS].theme
    : PRESETS.auxville.theme;

  const supabase = await createClient();
  const base = slugify(fields.name);
  // Two Cliques can share a name, so a taken address gets a short ending.
  for (const slug of [base, `${base}-${crypto.randomUUID().slice(0, 6)}`]) {
    const { error } = await supabase.from("cliques").insert({ ...fields, theme, slug });
    if (!error) redirect(`/clique/${slug}`);
    if (error.code !== "23505") break;
  }
  return { error: "Your Clique didn't start. Try again." };
}

export async function saveClique(id: string, _: FormState, form: FormData): Promise<FormState> {
  await requireViewer();
  const fields = readForm(form);
  if (!fields.name) return { error: "Your Clique needs a name." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cliques")
    .update(fields)
    .eq("id", id)
    .select("slug")
    .maybeSingle();
  if (error || !data) return { error: "Your changes didn't save. Try again." };
  redirect(`/clique/${data.slug}`);
}

async function getOwn(id: string) {
  const viewer = await requireViewer();
  const supabase = await createClient();
  const { data } = await supabase
    .from("cliques")
    .select("photo_path, theme")
    .eq("id", id)
    .eq("owner_id", viewer.id)
    .maybeSingle();
  return { viewer, supabase, clique: data };
}

export async function saveCliquePhoto(id: string, path: string): Promise<FormState> {
  const { supabase, clique } = await getOwn(id);
  if (!clique) return FAILED;
  const { error } = await supabase.from("cliques").update({ photo_path: path }).eq("id", id);
  if (error) return { error: "Your photo didn't save. Try again." };
  if (clique.photo_path) await supabase.storage.from("images").remove([clique.photo_path]);
  refresh();
  return { notice: "Photo saved." };
}

export async function saveCliqueTheme(id: string, input: unknown): Promise<FormState> {
  const { viewer, supabase, clique } = await getOwn(id);
  if (!clique) return FAILED;
  const theme = parseTheme(input);
  if (theme.image && !theme.image.startsWith(`${viewer.id}/`)) theme.image = null;
  const { error } = await supabase.from("cliques").update({ theme }).eq("id", id);
  if (error) return { error: "Your paint didn't save. Try again." };
  const previous = parseTheme(clique.theme).image;
  if (previous && previous !== theme.image) {
    await supabase.storage.from("images").remove([previous]);
  }
  refresh();
  return { notice: "Saved." };
}

export async function deleteClique(id: string): Promise<FormState> {
  const { supabase, clique } = await getOwn(id);
  if (!clique) return FAILED;
  const { error } = await supabase.from("cliques").delete().eq("id", id);
  if (error) return FAILED;
  const images = [clique.photo_path, parseTheme(clique.theme).image].filter((path) => path != null);
  if (images.length) await supabase.storage.from("images").remove(images);
  redirect("/cliques");
}

export async function joinClique(id: string): Promise<FormState> {
  await requireViewer();
  const supabase = await createClient();
  const { error } = await supabase.from("clique_members").insert({ clique_id: id });
  // 23505 means they already joined or asked, so there's nothing left to do.
  if (error && error.code !== "23505") return FAILED;
  refresh();
  return null;
}

/** Leaves a Clique, or cancels a request to join it. */
export async function leaveClique(id: string): Promise<FormState> {
  const viewer = await requireViewer();
  return dropMember(id, viewer.id);
}

/** Turns down a request, or lets someone who was removed ask again. */
export async function dropMember(id: string, profileId: string): Promise<FormState> {
  await requireViewer();
  const supabase = await createClient();
  const { error } = await supabase
    .from("clique_members")
    .delete()
    .eq("clique_id", id)
    .eq("profile_id", profileId);
  if (error) return FAILED;
  refresh();
  return null;
}

export async function setMember(
  id: string,
  profileId: string,
  status: "member" | "removed",
): Promise<FormState> {
  await requireViewer();
  const supabase = await createClient();
  const { error } = await supabase
    .from("clique_members")
    .update({ status })
    .eq("clique_id", id)
    .eq("profile_id", profileId);
  if (error) return FAILED;
  refresh();
  return null;
}

/** Takes a post out of the Clique. It stays on its author's crib. */
export async function takePostOut(postId: string): Promise<FormState> {
  await requireViewer();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("posts")
    .update({ clique_id: null })
    .eq("id", postId)
    .select("id");
  if (error || !data.length) return FAILED;
  refresh();
  return null;
}
