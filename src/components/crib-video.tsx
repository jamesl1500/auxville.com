"use client";

import { useEffect, useRef, useState } from "react";
import { watchUrl } from "@/lib/youtube";
import { usePlayer } from "./player";

/** The parts of YouTube's IFrame Player API used here. */
type YouTubePlayer = { playVideo: () => void; pauseVideo: () => void };
type YouTubeApi = {
  Player: new (
    iframe: HTMLIFrameElement,
    options: {
      events: {
        onReady: () => void;
        onStateChange: (event: { data: number }) => void;
        onError: (event: { data: number }) => void;
      };
    },
  ) => YouTubePlayer;
};
declare global {
  interface Window {
    YT?: Partial<YouTubeApi>;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const PLAYING = 1;
// Removed or private, and the two codes for "can't be played on other sites".
const GONE = [100, 101, 150];

let api: Promise<YouTubeApi> | null = null;
function loadApi() {
  api ??= new Promise<YouTubeApi>((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT as YouTubeApi);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      api = null;
      script.remove();
      reject(new Error("YouTube's player script didn't load"));
    };
    document.head.append(script);
  });
  return api;
}

/**
 * A crib song that plays from YouTube. YouTube's rules: the player stays visible, at least 200px
 * each way, with nothing on top of it, and starts by itself only once most of it is on screen.
 */
export function CribVideo({
  videoId,
  title,
  autoplay,
}: {
  videoId: string;
  title: string;
  autoplay?: boolean;
}) {
  const { playing, pause, canOffer } = usePlayer();
  const stage = useRef<HTMLDivElement>(null);
  const player = useRef<YouTubePlayer>(null);
  const [gone, setGone] = useState(false);

  // Next.js keeps pages a neighbor has left in the document, hidden, where an iframe would play on.
  // Building it here means leaving the page removes it.
  useEffect(() => {
    const iframe = document.createElement("iframe");
    const query = new URLSearchParams({
      enablejsapi: "1",
      playsinline: "1",
      origin: window.location.origin,
    });
    iframe.src = `https://www.youtube-nocookie.com/embed/${videoId}?${query}`;
    iframe.title = title;
    iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.className = "absolute inset-0 size-full";
    stage.current?.append(iframe);

    let left = false;
    let observer: IntersectionObserver | undefined;
    loadApi().then(
      ({ Player }) => {
        if (left) return;
        const next = new Player(iframe, {
          events: {
            onReady: () => {
              if (left) return;
              player.current = next;
              if (!autoplay) return;
              observer = new IntersectionObserver(
                ([entry]) => {
                  if (!entry.isIntersecting) return;
                  observer?.disconnect();
                  if (canOffer()) next.playVideo();
                },
                { threshold: 0.6 },
              );
              observer.observe(iframe);
            },
            onStateChange: ({ data }) => {
              if (!left && data === PLAYING) pause();
            },
            onError: ({ data }) => {
              if (!left && GONE.includes(data)) setGone(true);
            },
          },
        });
      },
      // The video still plays by hand without the script.
      () => {},
    );
    return () => {
      left = true;
      observer?.disconnect();
      player.current = null;
      iframe.remove();
    };
  }, [videoId, title, autoplay, pause, canOffer]);

  // One song at a time: a track started in the player bar takes over from the video.
  useEffect(() => {
    if (playing) player.current?.pauseVideo();
  }, [playing]);

  return (
    <div className="@container">
      <div ref={stage} className="relative h-[max(200px,56.25cqw)] bg-black" />
      {gone && (
        <p role="alert" className="mt-2 text-sm font-semibold">
          This song can’t play here anymore.{" "}
          <a href={watchUrl(videoId)} className="link" target="_blank" rel="noopener">
            Try it on YouTube
          </a>
        </p>
      )}
    </div>
  );
}
