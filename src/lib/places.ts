import "server-only";
import { cache } from "react";
import { must, PAGE_SIZE, PERSON, POST, type Person } from "./data";
import { createClient } from "./supabase/server";

const CLIQUE_CARD = "id, slug, name, about, photo_path, theme, member_count, join_mode";

/**
 * Turns everything but letters, numbers and & into a wildcard. That finds "St. Louis" from
 * "st louis", and stops the text from adding its own filters.
 */
const term = (search: string) => search.replace(/[^\p{L}\p{N}&]+/gu, "%").replace(/^%|%$/g, "");

// Blocks ----------------------------------------------------------------------

export async function getBlocks(search = "") {
  const supabase = await createClient();
  let query = supabase
    .from("blocks")
    .select("id, slug, kind, name, place, rep_count")
    .order("name");
  const text = term(search);
  if (text) query = query.or(`name.ilike.%${text}%,place.ilike.%${text}%,aka.ilike.%${text}%`);
  return must(await query);
}
export type BlockRow = Awaited<ReturnType<typeof getBlocks>>[number];

export const getBlock = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("blocks").select("*").eq("slug", slug).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
});

/** The blocks a neighbor reps, in the order they picked them. */
export const getRepped = cache(async (profileId: string) => {
  const supabase = await createClient();
  const rows = must(
    await supabase
      .from("block_reps")
      .select("block:blocks!block_reps_block_id_fkey(id, slug, kind, name, place)")
      .eq("profile_id", profileId)
      .order("created_at"),
  );
  return rows.map((row) => row.block);
});

export async function getReps(blockId: string, limit: number): Promise<Person[]> {
  const supabase = await createClient();
  const rows = must(
    await supabase
      .from("block_reps")
      .select(`person:profiles!block_reps_profile_id_fkey(${PERSON})`)
      .eq("block_id", blockId)
      .order("created_at", { ascending: false })
      .limit(limit),
  );
  return rows.map((row) => row.person);
}

// Cliques ---------------------------------------------------------------------

export async function findCliques(search: string) {
  const supabase = await createClient();
  let query = supabase
    .from("cliques")
    .select(CLIQUE_CARD)
    .order("member_count", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(48);
  const text = term(search);
  if (text) query = query.or(`name.ilike.%${text}%,about.ilike.%${text}%`);
  return must(await query);
}
export type CliqueCardRow = Awaited<ReturnType<typeof findCliques>>[number];

export async function getBlockCliques(blockId: string) {
  const supabase = await createClient();
  return must(
    await supabase
      .from("cliques")
      .select("slug, name, member_count")
      .eq("block_id", blockId)
      .order("member_count", { ascending: false })
      .limit(12),
  );
}

/** The Cliques a neighbor is in. */
export const getCliquesOf = cache(async (profileId: string) => {
  const supabase = await createClient();
  const rows = must(
    await supabase
      .from("clique_members")
      .select(`clique:cliques!clique_members_clique_id_fkey(${CLIQUE_CARD})`)
      .eq("profile_id", profileId)
      .eq("status", "member")
      .order("created_at", { ascending: false }),
  );
  return rows.map((row) => row.clique);
});

export const getClique = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cliques")
    .select(
      `*, owner:profiles!cliques_owner_id_fkey(${PERSON}),
       block:blocks!cliques_block_id_fkey(slug, name)`,
    )
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
});

export type MemberStatus = "pending" | "member" | "removed";

export async function getMembership(cliqueId: string, viewerId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clique_members")
    .select("status")
    .eq("clique_id", cliqueId)
    .eq("profile_id", viewerId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.status ?? null) as MemberStatus | null;
}

/** Only the leader can see anyone who isn't a member yet, or anymore. */
export async function getMembers(cliqueId: string, status: MemberStatus, limit = 500) {
  const supabase = await createClient();
  const rows = must(
    await supabase
      .from("clique_members")
      .select(`person:profiles!clique_members_profile_id_fkey(${PERSON})`)
      .eq("clique_id", cliqueId)
      .eq("status", status)
      .order("created_at")
      .limit(limit),
  );
  return rows.map((row) => row.person) as Person[];
}

/** How many people are waiting to get into each Clique the viewer leads, by Clique id. */
export async function countWaiting(viewerId: string) {
  const supabase = await createClient();
  const rows = must(
    await supabase
      .from("clique_members")
      .select("clique_id")
      .eq("status", "pending")
      .neq("profile_id", viewerId),
  );
  const counts: Record<string, number> = {};
  for (const { clique_id } of rows) counts[clique_id] = (counts[clique_id] ?? 0) + 1;
  return counts;
}

export async function getPlacePosts(
  place: { clique_id: string } | { block_id: string },
  before?: string,
) {
  const supabase = await createClient();
  const [column, id] = Object.entries(place)[0] as ["clique_id" | "block_id", string];
  let query = supabase
    .from("posts")
    .select(POST)
    .eq(column, id)
    .order("created_at", { ascending: false })
    .limit(PAGE_SIZE);
  if (before) query = query.lt("created_at", before);
  return must(await query);
}
