-- Auxville MVP: neighbors (profiles), tracks, posts, friendships and the Top 8.
-- Cribs are public to read. Every write is limited to the signed-in neighbor by RLS.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Profiles ------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique
    check (username ~ '^[a-z0-9_]{3,20}$')
    check (username not in ('admin', 'auxville', 'support', 'staff', 'moderator', 'official')),
  display_name text not null check (char_length(btrim(display_name)) between 1 and 40),
  headline text not null default '' check (char_length(headline) <= 120),
  mood text not null default '' check (char_length(mood) <= 40),
  city text not null default '' check (char_length(city) <= 60),
  about text not null default '' check (char_length(about) <= 2000),
  meet text not null default '' check (char_length(meet) <= 1000),
  likes_music text not null default '' check (char_length(likes_music) <= 500),
  likes_movies text not null default '' check (char_length(likes_movies) <= 500),
  likes_heroes text not null default '' check (char_length(likes_heroes) <= 500),
  avatar_path text check (avatar_path like id::text || '/%' and char_length(avatar_path) <= 200),
  song_track_id uuid,
  theme jsonb not null default '{}'::jsonb
    check (jsonb_typeof(theme) = 'object' and octet_length(theme::text) <= 4000),
  created_at timestamptz not null default now()
);

-- Tracks --------------------------------------------------------------------

create table public.tracks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 100),
  artist text not null check (char_length(btrim(artist)) between 1 and 100),
  audio_path text not null
    check (audio_path like owner_id::text || '/%' and char_length(audio_path) <= 200),
  cover_path text
    check (cover_path like owner_id::text || '/%' and char_length(cover_path) <= 200),
  created_at timestamptz not null default now()
);
create index tracks_owner_idx on public.tracks (owner_id, created_at desc);

-- A crib song can be any neighbor's track. It goes quiet if the track is deleted.
alter table public.profiles
  add constraint profiles_song_track_id_fkey
  foreign key (song_track_id) references public.tracks (id) on delete set null;
create index profiles_song_idx on public.profiles (song_track_id);

-- Posts ---------------------------------------------------------------------

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('words', 'photo', 'track')),
  body text not null default '' check (char_length(body) <= 3000),
  photo_path text
    check (photo_path like author_id::text || '/%' and char_length(photo_path) <= 200),
  photo_alt text not null default '' check (char_length(photo_alt) <= 300),
  track_id uuid references public.tracks (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint posts_shape check (
    case kind
      when 'words' then btrim(body) <> '' and photo_path is null and track_id is null
      when 'photo' then photo_path is not null and track_id is null
      else track_id is not null and photo_path is null
    end
  )
);
create index posts_created_idx on public.posts (created_at desc);
create index posts_author_idx on public.posts (author_id, created_at desc);
create index posts_track_idx on public.posts (track_id);

-- Friendships ---------------------------------------------------------------

create table public.friendships (
  requester_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester_id, addressee_id),
  check (requester_id <> addressee_id)
);
-- One row per pair, whoever asked first.
create unique index friendships_pair_idx on public.friendships
  (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index friendships_addressee_idx on public.friendships (addressee_id, status);

create table public.top_friends (
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  friend_id uuid not null references public.profiles (id) on delete cascade,
  position smallint not null check (position between 1 and 8),
  primary key (owner_id, friend_id),
  unique (owner_id, position)
);
create index top_friends_friend_idx on public.top_friends (friend_id);

-- Functions and triggers ----------------------------------------------------

-- Sign-up sends username and display_name as metadata. The table's own checks
-- validate them, so a bad username stops the sign-up.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  wanted text := lower(coalesce(new.raw_user_meta_data ->> 'username', ''));
begin
  if wanted = '' then
    wanted := 'n_' || substr(replace(new.id::text, '-', ''), 1, 16);
  end if;
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    wanted,
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), wanted)
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Unfriending takes both neighbors out of each other's Top 8.
create function private.clear_top_friends() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.top_friends
  where (owner_id = old.requester_id and friend_id = old.addressee_id)
     or (owner_id = old.addressee_id and friend_id = old.requester_id);
  return old;
end $$;

create trigger on_friendship_deleted
  after delete on public.friendships
  for each row execute function private.clear_top_friends();

-- Replaces the caller's Top 8 in one transaction, in the order given.
create function public.set_top_friends(friend_ids uuid[]) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.top_friends where owner_id = (select auth.uid());
  insert into public.top_friends (owner_id, friend_id, position)
  select (select auth.uid()), f.id, f.ord
  from unnest(friend_ids) with ordinality as f (id, ord);
end $$;

-- The caller's friends' posts and their own, newest first.
create function public.friends_feed(before timestamptz default null, max_rows int default 20)
returns setof public.posts
language sql stable security invoker set search_path = '' as $$
  select p.*
  from public.posts p
  where (before is null or p.created_at < before)
    and (
      p.author_id = (select auth.uid())
      or p.author_id in (
        select case when f.requester_id = (select auth.uid())
                    then f.addressee_id else f.requester_id end
        from public.friendships f
        where f.status = 'accepted'
          and (select auth.uid()) in (f.requester_id, f.addressee_id)
      )
    )
  order by p.created_at desc
  limit least(max_rows, 50)
$$;

revoke all on function public.set_top_friends(uuid[]) from public, anon;
revoke all on function public.friends_feed(timestamptz, int) from public, anon;
grant execute on function public.set_top_friends(uuid[]) to authenticated;
grant execute on function public.friends_feed(timestamptz, int) to authenticated;

-- Grants --------------------------------------------------------------------

revoke all on public.profiles, public.tracks, public.posts, public.friendships, public.top_friends
  from anon, authenticated;
grant select on public.profiles, public.tracks, public.posts, public.friendships, public.top_friends
  to anon, authenticated;
grant update (
  display_name, headline, mood, city, about, meet, likes_music, likes_movies, likes_heroes,
  avatar_path, song_track_id, theme
) on public.profiles to authenticated;
grant insert (title, artist, audio_path, cover_path), delete on public.tracks to authenticated;
grant insert (kind, body, photo_path, photo_alt, track_id), delete on public.posts to authenticated;
grant insert (addressee_id), update (status), delete on public.friendships to authenticated;
grant insert, delete on public.top_friends to authenticated;
grant all on public.profiles, public.tracks, public.posts, public.friendships, public.top_friends
  to service_role;

-- Row level security ---------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.tracks enable row level security;
alter table public.posts enable row level security;
alter table public.friendships enable row level security;
alter table public.top_friends enable row level security;

create policy "Cribs are public" on public.profiles for select using (true);
create policy "Neighbors edit their own crib" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Tracks are public" on public.tracks for select using (true);
create policy "Neighbors add their own tracks" on public.tracks for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "Neighbors delete their own tracks" on public.tracks for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy "Posts are public" on public.posts for select using (true);
create policy "Neighbors post as themselves" on public.posts for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and (track_id is null or exists (
      select 1 from public.tracks t where t.id = track_id and t.owner_id = (select auth.uid())
    ))
  );
create policy "Neighbors delete their own posts" on public.posts for delete to authenticated
  using (author_id = (select auth.uid()));

create policy "Friendships are public, requests are private" on public.friendships for select
  using (status = 'accepted' or (select auth.uid()) in (requester_id, addressee_id));
create policy "Neighbors send friend requests" on public.friendships for insert to authenticated
  with check (requester_id = (select auth.uid()) and status = 'pending');
create policy "Only the person asked can accept" on public.friendships for update to authenticated
  using (addressee_id = (select auth.uid()) and status = 'pending')
  with check (addressee_id = (select auth.uid()) and status = 'accepted');
create policy "Either side can end it" on public.friendships for delete to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));

create policy "Top 8s are public" on public.top_friends for select using (true);
create policy "Top 8 is friends only" on public.top_friends for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.friendships f
      where f.status = 'accepted'
        and ((f.requester_id = owner_id and f.addressee_id = friend_id)
          or (f.addressee_id = owner_id and f.requester_id = friend_id))
    )
  );
create policy "Neighbors clear their own Top 8" on public.top_friends for delete to authenticated
  using (owner_id = (select auth.uid()));

-- Storage -------------------------------------------------------------------

-- Public buckets serve files by URL. Files live in a folder named for their owner.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('images', 'images', true, 8388608,
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('audio', 'audio', true, 31457280,
    array['audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/wav', 'audio/x-wav',
          'audio/wave', 'audio/ogg']);

create policy "Neighbors upload to their own folder" on storage.objects for insert to authenticated
  with check (
    bucket_id in ('images', 'audio')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "Neighbors see their own files" on storage.objects for select to authenticated
  using (
    bucket_id in ('images', 'audio')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "Neighbors delete their own files" on storage.objects for delete to authenticated
  using (
    bucket_id in ('images', 'audio')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
