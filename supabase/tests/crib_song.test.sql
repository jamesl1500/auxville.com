begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.dev', '{"username":"ava"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.dev', '{"username":"bo_1"}');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

select lives_ok($$update public.profiles set song_youtube_id = 'dQw4w9WgXcQ' where username = 'ava'$$, 'sets a YouTube song');
select throws_ok($$update public.profiles set song_youtube_id = 'x"><script>' where username = 'ava'$$, '23514', null, 'only a video id fits');

insert into public.tracks (title, artist, audio_path)
values ('Song', 'Ava', '00000000-0000-0000-0000-00000000000a/song.mp3');
select throws_ok($$update public.profiles set song_track_id = (select id from public.tracks) where username = 'ava'$$, '23514', null, 'one song at a time');
select lives_ok($$update public.profiles set song_track_id = (select id from public.tracks), song_youtube_id = null where username = 'ava'$$, 'swaps to a track');

update public.profiles set song_youtube_id = 'dQw4w9WgXcQ' where username = 'bo_1';
select is((select song_youtube_id from public.profiles where username = 'bo_1'), null, 'cannot change a neighbor''s song');

set local role anon;
select is((select count(*)::int from public.profiles where song_track_id is not null), 1, 'visitors see crib songs');

select * from finish();
rollback;
