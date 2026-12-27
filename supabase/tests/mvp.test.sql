begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.dev', '{"username":"Ava","display_name":"Ava"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.dev', '{"username":"bo_1"}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@test.dev', '{}');

select is((select username from public.profiles where id::text like '%0a'), 'ava', 'usernames are lowercased');
select is((select display_name from public.profiles where id::text like '%0b'), 'bo_1', 'display name falls back to username');
select is((select count(*)::int from public.profiles where id::text like '%0c'), 1, 'sign-up without metadata still gets a crib');
select throws_ok(
  $$insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'd@test.dev', '{"username":"admin"}')$$,
  '23514', null, 'reserved usernames are refused');

-- Ava
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

select lives_ok($$update public.profiles set mood = 'blessed' where username = 'ava'$$, 'edits own crib');
update public.profiles set mood = 'hacked' where username = 'bo_1';
select is((select mood from public.profiles where username = 'bo_1'), '', 'cannot edit another crib');
select throws_ok($$update public.profiles set username = 'zed' where username = 'ava'$$, '42501', null, 'username is fixed');
select throws_ok(
  $$update public.profiles set avatar_path = '00000000-0000-0000-0000-00000000000b/x.jpg' where username = 'ava'$$,
  '23514', null, 'avatar must be in own folder');

select lives_ok($$insert into public.posts (kind, body) values ('words', 'first bars')$$, 'posts words');
select throws_ok($$insert into public.posts (kind, body) values ('photo', 'no photo')$$, '23514', null, 'photo post needs a photo');
insert into public.tracks (title, artist, audio_path) values ('T', 'Ava', '00000000-0000-0000-0000-00000000000a/t.mp3');

select lives_ok($$insert into public.friendships (addressee_id) values ('00000000-0000-0000-0000-00000000000b')$$, 'sends a request');
update public.friendships set status = 'accepted';
select is((select status from public.friendships), 'pending', 'cannot accept own request');
select throws_ok(
  $$select public.set_top_friends(array['00000000-0000-0000-0000-00000000000b']::uuid[])$$,
  '42501', null, 'a pending friend cannot be in the Top 8');

-- A stranger cannot see the pending request
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}';
select is((select count(*)::int from public.friendships), 0, 'requests are private');
select throws_ok(
  $$insert into public.posts (kind, track_id) select 'track', id from public.tracks$$,
  '42501', null, 'cannot post another neighbor''s track as your own');

-- Bo accepts, and both can rank each other
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
update public.friendships set status = 'accepted';
select is((select status from public.friendships), 'accepted', 'the person asked can accept');
select throws_ok(
  $$insert into public.friendships (addressee_id) values ('00000000-0000-0000-0000-00000000000a')$$,
  '23505', null, 'one friendship per pair');
select lives_ok($$select public.set_top_friends(array['00000000-0000-0000-0000-00000000000a']::uuid[])$$, 'sets a Top 8');
select is((select count(*)::int from public.friends_feed()), 1, 'feed has friends'' posts');

delete from public.friendships;
select is((select count(*)::int from public.top_friends), 0, 'unfriending clears the Top 8');

set local role anon;
select throws_ok($$insert into public.posts (kind, body) values ('words', 'x')$$, '42501', null, 'signed-out visitors cannot post');

select * from finish();
rollback;
