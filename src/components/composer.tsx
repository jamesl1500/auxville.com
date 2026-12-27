"use client";

import { useRef, useState, useTransition } from "react";
import { createPost } from "@/app/actions/posts";
import type { FormState, PostPlace } from "@/lib/types";
import { AUDIO_ACCEPT, IMAGE_ACCEPT, removeUploads, uploadAudio, uploadImage } from "@/lib/upload";
import { Field, Message } from "./form";

const KINDS = { words: "Words", photo: "Photo", track: "Music" } as const;
type Kind = keyof typeof KINDS;

async function submit(kind: Kind, form: FormData, place?: PostPlace): Promise<FormState> {
  const text = (key: string) => String(form.get(key) ?? "");
  const file = (key: string) => {
    const value = form.get(key);
    return value instanceof File && value.size > 0 ? value : null;
  };
  const body = text("body");

  if (kind === "words") {
    return body.trim() ? createPost({ kind, body }, place) : { error: "Write something first." };
  }
  if (kind === "photo") {
    const photo = file("photo");
    if (!photo) return { error: "Pick a photo first." };
    const photoPath = await uploadImage(photo, 2048);
    const result = await createPost({ kind, body, photoPath, photoAlt: text("photo_alt") }, place);
    if (result?.error) await removeUploads("images", [photoPath]);
    return result;
  }
  const audio = file("audio");
  if (!audio) return { error: "Pick a track first." };
  const cover = file("cover");
  const coverPath = cover ? await uploadImage(cover, 800) : undefined;
  let audioPath: string | undefined;
  let result: FormState = null;
  try {
    audioPath = await uploadAudio(audio);
    result = await createPost(
      {
        kind,
        body,
        title: text("title"),
        artist: text("artist"),
        audioPath,
        coverPath,
      },
      place,
    );
    return result;
  } finally {
    if (!result?.notice) {
      await removeUploads("images", [coverPath]);
      await removeUploads("audio", [audioPath]);
    }
  }
}

export function Composer({
  artist,
  place,
  title = "Share something",
}: {
  artist: string;
  place?: PostPlace;
  title?: string;
}) {
  const [kind, setKind] = useState<Kind>("words");
  const [state, setState] = useState<FormState>(null);
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  return (
    <section className="box" aria-labelledby="composer-title">
      <h2 id="composer-title" className="box-title">
        {title}
      </h2>
      <form
        ref={form}
        className="box-body"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          setState(null);
          start(async () => {
            let result: FormState;
            try {
              result = await submit(kind, data, place);
            } catch (error) {
              result = {
                error: error instanceof Error ? error.message : "Your post didn't go up.",
              };
            }
            setState(result);
            if (result?.notice) form.current?.reset();
          });
        }}
      >
        {/* Locked while posting, so finishing one post can't clear the start of the next. */}
        <fieldset disabled={pending} className="space-y-3">
          <div className="flex gap-1" role="group" aria-label="What are you sharing?">
            {(Object.keys(KINDS) as Kind[]).map((key) => (
              <button
                key={key}
                type="button"
                className="tab"
                aria-pressed={kind === key}
                onClick={() => {
                  setKind(key);
                  setState(null);
                }}
              >
                {KINDS[key]}
              </button>
            ))}
          </div>

          {kind === "photo" && (
            <>
              <Field label="Photo" name="photo" type="file" accept={IMAGE_ACCEPT} />
              <Field
                label="Describe it"
                name="photo_alt"
                maxLength={300}
                hint="Read aloud to neighbors who can't see the photo."
              />
            </>
          )}
          {kind === "track" && (
            <>
              <Field
                label="Track"
                name="audio"
                type="file"
                accept={AUDIO_ACCEPT}
                hint="Up to 30 MB. Only upload music you made or have the rights to share."
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Title" name="title" required maxLength={100} />
                <Field
                  label="Artist"
                  name="artist"
                  required
                  maxLength={100}
                  defaultValue={artist}
                />
              </div>
              <Field label="Cover art (optional)" name="cover" type="file" accept={IMAGE_ACCEPT} />
            </>
          )}
          <Field
            area
            label={kind === "words" ? "Your words" : "Caption (optional)"}
            name="body"
            rows={kind === "words" ? 4 : 2}
            maxLength={3000}
            hint={
              kind === "words"
                ? "Line breaks stay where you put them, so poems keep their shape."
                : undefined
            }
          />
          <Message state={state} />
          <button type="submit" className="btn">
            {pending ? (kind === "words" ? "Posting…" : "Uploading…") : "Post"}
          </button>
        </fieldset>
      </form>
    </section>
  );
}
