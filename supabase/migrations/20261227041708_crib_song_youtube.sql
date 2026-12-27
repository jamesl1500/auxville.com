-- A crib song can also be a YouTube video. Only its id is stored: YouTube doesn't let sites keep
-- titles and thumbnails, and its player shows the title anyway.
alter table public.profiles
  add column song_youtube_id text check (song_youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  add constraint profiles_one_song check (song_track_id is null or song_youtube_id is null);

grant update (song_youtube_id) on public.profiles to authenticated;
