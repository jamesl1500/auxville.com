"use server";

import { refresh } from "next/cache";
import { requireViewer } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";

export async function repBlock(id: string): Promise<FormState> {
  await requireViewer();
  const supabase = await createClient();
  const { error } = await supabase.from("block_reps").insert({ block_id: id });
  if (error?.code === "P0003") {
    return { error: "You can rep three blocks. Stop repping one to add this one." };
  }
  // 23505 means they already rep it, so there's nothing left to do.
  if (error && error.code !== "23505") return { error: "That didn't go through. Try again." };
  refresh();
  return null;
}

export async function leaveBlock(id: string): Promise<FormState> {
  const viewer = await requireViewer();
  const supabase = await createClient();
  const { error } = await supabase
    .from("block_reps")
    .delete()
    .eq("block_id", id)
    .eq("profile_id", viewer.id);
  if (error) return { error: "That didn't go through. Try again." };
  refresh();
  return null;
}
