export type AuxTrack = {
  id: string;
  title: string;
  artist: string;
  src: string;
  cover: string | null;
  owner: { username: string; name: string };
};

/** Where a post goes besides its author's crib. */
export type PostPlace = { clique_id: string } | { block_id: string };

/** What a form action returns when it stays on the page. */
export type FormState = { error?: string; notice?: string } | null;
