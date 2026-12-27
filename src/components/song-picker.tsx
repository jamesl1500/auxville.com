"use client";

import { useState, useTransition } from "react";
import { findSong, setCribSong } from "@/app/actions/crib";
import type { FormState, FoundSong, SongChoice } from "@/lib/types";
import { Message } from "./form";

type Track = { id: string; title: string; artist: string };

export function SongPicker({
  canSearch,
  tracks,
  trackId,
  videoId,
}: {
  canSearch: boolean;
  tracks: Track[];
  trackId: string | null;
  videoId: string | null;
}) {
  const [state, setState] = useState<FormState>(null);
  const [songs, setSongs] = useState<FoundSong[] | null>(null);
  const [pending, start] = useTransition();

  const pick = (choice: SongChoice | null) => {
    setState(null);
    start(async () => setState(await setCribSong(choice)));
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const input = String(new FormData(event.currentTarget).get("song") ?? "");
          setState(null);
          start(async () => {
            const { songs: found, ...result } = await findSong(input);
            setSongs(found ?? null);
            setState(result);
          });
        }}
      >
        <label htmlFor="find-song" className="label">
          {canSearch ? "Search for a song, or paste a YouTube link" : "Paste a YouTube link"}
        </label>
        <div className="flex gap-2">
          <input
            id="find-song"
            name="song"
            type="text"
            required
            maxLength={300}
            autoComplete="off"
            className="field min-w-0 flex-1"
            aria-describedby="find-song-hint"
          />
          <button type="submit" disabled={pending} className="btn shrink-0">
            {pending ? "One second…" : canSearch ? "Find it" : "Add it"}
          </button>
        </div>
        <p id="find-song-hint" className="hint">
          {!canSearch && (
            <>
              <a href="https://music.youtube.com" className="link" target="_blank" rel="noopener">
                Find your song on YouTube Music
              </a>
              , then copy its link from Share.{" "}
            </>
          )}
          Songs play from YouTube, under{" "}
          <a href="https://www.youtube.com/t/terms" className="link" target="_blank" rel="noopener">
            YouTube’s terms
          </a>{" "}
          and{" "}
          <a
            href="https://policies.google.com/privacy"
            className="link"
            target="_blank"
            rel="noopener"
          >
            Google’s privacy policy
          </a>
          .
        </p>
      </form>

      <Message state={state} />

      {songs && (
        <section aria-label="Songs from YouTube">
          <h3 className="mb-2 font-bold">From YouTube</h3>
          {songs.length === 0 && <p>No songs found. Try the artist and the title together.</p>}
          <ul className="divide-y divide-current/20">
            {songs.map((song) => (
              <li key={song.videoId} className="flex flex-wrap items-center gap-3 py-2">
                {song.thumbnail && (
                  <img src={song.thumbnail} alt="" className="aspect-video w-24 object-cover" />
                )}
                <p className="min-w-32 flex-1 leading-tight">
                  <strong className="block">{song.title}</strong>
                  <span className="text-sm">{song.channel}</span>
                </p>
                {song.videoId === videoId ? (
                  <p className="text-sm font-semibold">Playing on your crib</p>
                ) : (
                  <button
                    type="button"
                    className="btn btn-small btn-quiet"
                    disabled={pending}
                    aria-label={`Put ${song.title} on my crib`}
                    onClick={() => pick({ videoId: song.videoId })}
                  >
                    Put on my crib
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {tracks.length > 0 && (
        <div>
          <label htmlFor="track" className="label">
            Or play a track from Auxville
          </label>
          <select
            id="track"
            className="field"
            value={trackId ?? ""}
            disabled={pending}
            onChange={(event) => {
              if (event.currentTarget.value) pick({ trackId: event.currentTarget.value });
            }}
          >
            <option value="">Choose a track</option>
            {tracks.map((track) => (
              <option key={track.id} value={track.id}>
                {track.title} by {track.artist}
              </option>
            ))}
          </select>
        </div>
      )}

      {(trackId || videoId) && (
        <button
          type="button"
          className="btn btn-quiet"
          disabled={pending}
          onClick={() => pick(null)}
        >
          Take the song off my crib
        </button>
      )}
    </div>
  );
}
