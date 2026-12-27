import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { saveCrib } from "@/app/actions/crib";
import { AvatarUpload } from "@/components/avatar-upload";
import { CribVideo } from "@/components/crib-video";
import { ActionForm, Field } from "@/components/form";
import { Loading } from "@/components/loading";
import { AutoplaySetting } from "@/components/player";
import { SongPicker } from "@/components/song-picker";
import { getCrib, getOwnTracks, requireViewer } from "@/lib/data";
import { canSearch } from "@/lib/youtube-api";

export const metadata: Metadata = { title: "Edit my crib" };

export default function EditPage() {
  return (
    <Suspense fallback={<Loading />}>
      <EditContent />
    </Suspense>
  );
}

async function EditContent() {
  const viewer = await requireViewer();
  const [tracks, crib] = await Promise.all([getOwnTracks(viewer.id), getCrib(viewer.username)]);
  // The crib song can be a neighbor's track, so keep it in the list of choices.
  const song = crib?.song;
  const choices =
    song && !tracks.some((track) => track.id === song.id) ? [song, ...tracks] : tracks;

  return (
    <div className="shell max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-bubble text-3xl">Edit my crib</h1>
        <Link href="/paint-shop" className="btn btn-quiet">
          Go to the Paint Shop
        </Link>
      </div>

      <section className="box">
        <h2 className="box-title">Photo</h2>
        <div className="box-body">
          <AvatarUpload person={viewer} />
        </div>
      </section>

      <section id="song" className="box scroll-mt-4">
        <h2 className="box-title">Crib song</h2>
        <div className="box-body space-y-4">
          {viewer.song_youtube_id ? (
            <div className="max-w-md">
              <CribVideo
                key={viewer.song_youtube_id}
                videoId={viewer.song_youtube_id}
                title="Your crib song on YouTube"
              />
            </div>
          ) : (
            <p>
              {song ? (
                <>
                  <strong>{song.title}</strong> by {song.artist} plays when neighbors visit.
                </>
              ) : (
                "Pick the song neighbors hear when they walk in."
              )}
            </p>
          )}
          <SongPicker
            canSearch={canSearch}
            tracks={choices}
            trackId={viewer.song_track_id}
            videoId={viewer.song_youtube_id}
          />
        </div>
      </section>

      <section className="box">
        <h2 className="box-title">Details</h2>
        <div className="box-body">
          <ActionForm action={saveCrib} submit="Save my crib">
            <Field
              label="Name"
              name="display_name"
              required
              maxLength={40}
              defaultValue={viewer.display_name}
            />
            <Field
              label="Headline"
              name="headline"
              maxLength={120}
              defaultValue={viewer.headline}
              hint="The quote next to your photo."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Mood" name="mood" maxLength={40} defaultValue={viewer.mood} />
              <Field
                label="City"
                name="city"
                maxLength={60}
                defaultValue={viewer.city}
                hint="Everyone can see it. To rep a city or campus, visit its block."
              />
            </div>
            <Field
              area
              rows={6}
              label="About me"
              name="about"
              maxLength={2000}
              defaultValue={viewer.about}
            />
            <Field
              area
              rows={3}
              label="Who I’d like to meet"
              name="meet"
              maxLength={1000}
              defaultValue={viewer.meet}
            />
            <Field
              area
              rows={2}
              label="Music"
              name="likes_music"
              maxLength={500}
              defaultValue={viewer.likes_music}
            />
            <Field
              area
              rows={2}
              label="Movies and shows"
              name="likes_movies"
              maxLength={500}
              defaultValue={viewer.likes_movies}
            />
            <Field
              area
              rows={2}
              label="Heroes"
              name="likes_heroes"
              maxLength={500}
              defaultValue={viewer.likes_heroes}
            />
          </ActionForm>
        </div>
      </section>

      <section className="box">
        <h2 className="box-title">Sound</h2>
        <div className="box-body">
          <AutoplaySetting />
          <p className="hint">Saved on this device only.</p>
        </div>
      </section>
    </div>
  );
}
