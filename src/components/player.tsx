"use client";

import Link from "next/link";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type { AuxTrack } from "@/lib/types";

type Player = {
  track: AuxTrack | null;
  playing: boolean;
  /** Plays a track the neighbor picked, or pauses it if it's already on. */
  toggle: (track: AuxTrack) => void;
  /** Hands the aux to a crib's song, unless the neighbor is playing something they picked. */
  offer: (track: AuxTrack) => void;
  /** Whether a crib may start its song: not when crib songs are off or the neighbor's pick is on. */
  canOffer: () => boolean;
  pause: () => void;
};

const PlayerContext = createContext<Player | null>(null);

export function usePlayer() {
  const player = use(PlayerContext);
  if (!player) throw new Error("usePlayer needs a PlayerProvider above it");
  return player;
}

const AUTOPLAY_KEY = "auxville:crib-songs";
const autoplayOn = () => {
  try {
    return localStorage.getItem(AUTOPLAY_KEY) !== "off";
  } catch {
    return true;
  }
};

const clock = (seconds: number) => {
  const total = Number.isFinite(seconds) ? Math.floor(seconds) : 0;
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const audio = useRef<HTMLAudioElement>(null);
  // Who chose what's on: the neighbor, or a crib they walked into.
  const picked = useRef(false);
  const current = useRef<string | null>(null);
  const [track, setTrack] = useState<AuxTrack | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [time, setTime] = useState({ now: 0, total: 0 });

  const start = useCallback((next: AuxTrack) => {
    const element = audio.current;
    if (!element) return;
    if (current.current !== next.id) {
      current.current = next.id;
      element.src = next.src;
      setTrack(next);
      setFailed(false);
      setTime({ now: 0, total: 0 });
    }
    // Browsers block sound until the first tap. The bar then waits with a Play button.
    element.play().catch(() => setPlaying(false));
  }, []);

  const toggle = useCallback(
    (next: AuxTrack) => {
      picked.current = true;
      if (current.current === next.id && !audio.current?.paused) audio.current?.pause();
      else start(next);
    },
    [start],
  );

  const canOffer = useCallback(
    () => autoplayOn() && !(picked.current && !audio.current?.paused),
    [],
  );
  const pause = useCallback(() => audio.current?.pause(), []);

  const offer = useCallback(
    (next: AuxTrack) => {
      if (!canOffer()) return;
      picked.current = false;
      start(next);
    },
    [start, canOffer],
  );

  const eject = () => {
    audio.current?.pause();
    audio.current?.removeAttribute("src");
    current.current = null;
    picked.current = false;
    setTrack(null);
  };

  const value = useMemo(
    () => ({ track, playing, toggle, offer, canOffer, pause }),
    [track, playing, toggle, offer, canOffer, pause],
  );

  return (
    <PlayerContext value={value}>
      {children}
      <audio
        ref={audio}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => (picked.current = false)}
        onError={() => {
          if (current.current) setFailed(true);
        }}
        onTimeUpdate={(event) => {
          const { currentTime: now, duration: total } = event.currentTarget;
          setTime({ now, total });
        }}
        onLoadedMetadata={(event) => {
          const { duration: total } = event.currentTarget;
          setTime((value) => ({ ...value, total }));
        }}
      />
      {track && (
        <section
          aria-label="Now playing"
          className="sticky bottom-0 z-40 border-t-4 border-marigold bg-ink text-white"
        >
          <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2">
            <button
              type="button"
              onClick={() => toggle(track)}
              aria-label={playing ? "Pause" : "Play"}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-marigold text-ink"
            >
              <PlayIcon playing={playing} />
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <p className="truncate text-sm">
                  <strong>{track.title}</strong> by {track.artist}
                </p>
                <p className="hidden shrink-0 text-sm sm:block">
                  <Link
                    href={`/crib/${track.owner.username}`}
                    className="font-bold text-marigold underline underline-offset-2"
                  >
                    {track.owner.name}
                  </Link>{" "}
                  has the aux
                </p>
              </div>
              {failed ? (
                <p role="alert" className="text-sm text-marigold">
                  This track can’t be played. It may have been deleted.
                </p>
              ) : (
                <div className="flex items-center gap-2 text-xs tabular-nums">
                  <span>{clock(time.now)}</span>
                  <input
                    type="range"
                    className="cord"
                    aria-label="Seek"
                    aria-valuetext={`${clock(time.now)} of ${clock(time.total)}`}
                    min={0}
                    max={Number.isFinite(time.total) && time.total > 0 ? time.total : 1}
                    step={0.1}
                    value={time.now}
                    style={
                      { "--played": `${(100 * time.now) / (time.total || 1)}%` } as CSSProperties
                    }
                    onChange={(event) => {
                      const now = Number(event.currentTarget.value);
                      if (audio.current) audio.current.currentTime = now;
                      setTime((value) => ({ ...value, now }));
                    }}
                  />
                  <span>{clock(time.total)}</span>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={eject}
              aria-label="Unplug and close the player"
              className="grid size-11 shrink-0 place-items-center text-2xl"
            >
              ×
            </button>
          </div>
        </section>
      )}
    </PlayerContext>
  );
}

function PlayIcon({ playing }: { playing: boolean }) {
  return (
    <svg viewBox="0 0 20 20" className="size-5" fill="currentColor" aria-hidden="true">
      {playing ? <path d="M4 3h4v14H4zM12 3h4v14h-4z" /> : <path d="M5 2l13 8-13 8z" />}
    </svg>
  );
}

export function PlayButton({ track }: { track: AuxTrack }) {
  const { track: current, playing, toggle } = usePlayer();
  const on = playing && current?.id === track.id;
  return (
    <button
      type="button"
      onClick={() => toggle(track)}
      aria-label={`${on ? "Pause" : "Play"} ${track.title}`}
      className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-ink bg-marigold text-ink"
    >
      <PlayIcon playing={on} />
    </button>
  );
}

/** Plays a crib's song when someone walks in. */
export function CribSong({ track }: { track: AuxTrack }) {
  const { offer } = usePlayer();
  useEffect(() => {
    offer(track);
    // Only a different song should restart it, not a re-render of the same crib.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track.id]);
  return null;
}

export function AutoplaySetting() {
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => {
    // Read after mount, because the server can't see this browser's setting.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOn(autoplayOn());
  }, []);
  return (
    <label className="flex items-center gap-2">
      <input
        type="checkbox"
        className="size-5"
        checked={on ?? true}
        disabled={on === null}
        onChange={(event) => {
          const next = event.currentTarget.checked;
          setOn(next);
          try {
            localStorage.setItem(AUTOPLAY_KEY, next ? "on" : "off");
          } catch {
            // Private browsing can block storage. The choice then lasts until reload.
          }
        }}
      />
      Play crib songs automatically when I visit
    </label>
  );
}
