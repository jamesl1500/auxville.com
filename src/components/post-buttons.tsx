"use client";

import { useState, useTransition } from "react";
import { setCribSong } from "@/app/actions/crib";
import { deletePost } from "@/app/actions/posts";
import type { FormState, SongChoice } from "@/lib/types";

export function DeletePost({ id }: { id: string }) {
  const [confirming, setConfirming] = useState(false);
  const [state, setState] = useState<FormState>(null);
  const [pending, start] = useTransition();
  if (!confirming) {
    return (
      <button
        type="button"
        className="min-h-10 px-2 text-sm font-semibold underline"
        onClick={() => setConfirming(true)}
      >
        Delete
      </button>
    );
  }
  return (
    <div className="flex flex-wrap justify-end gap-2">
      <button
        type="button"
        className="btn btn-small"
        disabled={pending}
        onClick={() => start(async () => setState(await deletePost(id)))}
      >
        Delete for good
      </button>
      <button
        type="button"
        className="btn btn-small btn-quiet"
        onClick={() => setConfirming(false)}
      >
        Keep it
      </button>
      {state?.error && (
        <p role="alert" className="w-full text-sm font-semibold">
          {state.error}
        </p>
      )}
    </div>
  );
}

export function CribSongButton({ song, current }: { song: SongChoice; current: boolean }) {
  const [state, setState] = useState<FormState>(null);
  const [pending, start] = useTransition();
  if (current) return <p className="text-sm font-semibold">Playing on your crib</p>;
  return (
    <div>
      <button
        type="button"
        className="btn btn-small btn-quiet"
        disabled={pending}
        onClick={() => start(async () => setState(await setCribSong(song)))}
      >
        Put on my crib
      </button>
      {state?.error && (
        <p role="alert" className="text-sm font-semibold">
          {state.error}
        </p>
      )}
    </div>
  );
}
