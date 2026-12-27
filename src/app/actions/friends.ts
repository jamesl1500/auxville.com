"use server";

import { refresh } from "next/cache";
import { requireViewer } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function check(id: string, error: { message: string } | null) {
  if (error) throw new Error(`Friend update for ${id} failed: ${error.message}`);
}

export async function addFriend(id: string) {
  const viewer = await requireViewer();
  if (!UUID.test(id)) return;
  const supabase = await createClient();
  const { error } = await supabase.from("friendships").insert({ addressee_id: id });
  if (error?.code === "23505") {
    // They asked first, so adding them back is a yes.
    await acceptFriend(id);
    return;
  }
  check(viewer.id, error);
  refresh();
}

export async function acceptFriend(id: string) {
  const viewer = await requireViewer();
  if (!UUID.test(id)) return;
  const supabase = await createClient();
  const { error } = await supabase
    .from("friendships")
    .update({ status: "accepted" })
    .eq("requester_id", id)
    .eq("addressee_id", viewer.id)
    .eq("status", "pending");
  check(id, error);
  refresh();
}

/** Unfriends, declines or cancels, depending on where things stand. */
export async function removeFriend(id: string) {
  const viewer = await requireViewer();
  if (!UUID.test(id)) return;
  const supabase = await createClient();
  const { error } = await supabase
    .from("friendships")
    .delete()
    .or(
      `and(requester_id.eq.${viewer.id},addressee_id.eq.${id}),and(requester_id.eq.${id},addressee_id.eq.${viewer.id})`,
    );
  check(id, error);
  refresh();
}
