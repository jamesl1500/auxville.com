begin;
create extension if not exists pgtap with schema extensions;
select plan(35);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.dev', '{"username":"ava_t"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.dev', '{"username":"bo_t"}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@test.dev', '{"username":"cy_t"}');

-- Ava starts two Cliques
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select lives_ok($$insert into public.cliques (slug, name) values ('t-open', 'Open')$$, 'starts a Clique');
insert into public.cliques (slug, name, join_mode) values ('t-ask', 'Ask', 'ask');
select is((select member_count from public.cliques where slug = 't-open'), 1, 'the leader is a member');
select throws_ok($$insert into public.cliques (slug, name, owner_id) values ('t-x', 'X', '00000000-0000-0000-0000-00000000000b')$$, '42501', null, 'cannot start one for someone else');
select throws_ok($$update public.cliques set member_count = 999$$, '42501', null, 'cannot fake a member count');
select throws_ok(
  $$update public.cliques set photo_path = '00000000-0000-0000-0000-00000000000b/x.jpg' where slug = 't-open'$$,
  '23514', null, 'photo must be in the leader''s folder');
delete from public.clique_members where profile_id = '00000000-0000-0000-0000-00000000000a';
select is((select member_count from public.cliques where slug = 't-open'), 1, 'a leader cannot leave');

-- Bo joins
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select throws_ok(
  $$insert into public.posts (kind, body, clique_id) select 'words', 'x', id from public.cliques where slug = 't-open'$$,
  '42501', null, 'outsiders cannot post in a Clique');
insert into public.clique_members (clique_id) select id from public.cliques where slug in ('t-open', 't-ask');
select is(
  (select array_agg(m.status order by c.slug) from public.clique_members m join public.cliques c on c.id = m.clique_id where profile_id::text like '%0b'),
  array['pending', 'member'], 'open lets you in, ask makes you wait');
select throws_ok($$insert into public.clique_members (clique_id, status) select id, 'member' from public.cliques where slug = 't-ask'$$, '42501', null, 'cannot pick your own status');
update public.clique_members set status = 'member' where status = 'pending';
select is((select member_count from public.cliques where slug = 't-ask'), 1, 'cannot approve yourself');
select throws_ok(
  $$insert into public.posts (kind, body, clique_id) select 'words', 'x', id from public.cliques where slug = 't-ask'$$,
  '42501', null, 'cannot post while waiting');
select lives_ok(
  $$insert into public.posts (kind, body, clique_id) select 'words', 'hey clique', id from public.cliques where slug = 't-open'$$,
  'members post');
select is((select count(*)::int from public.places_feed()), 1, 'the places feed has Clique posts');
update public.cliques set name = 'Mine now';
select is((select count(*)::int from public.cliques where name = 'Mine now'), 0, 'members cannot edit a Clique');
delete from public.cliques;
select is((select count(*)::int from public.cliques where slug like 't-%'), 2, 'members cannot delete a Clique');
update public.posts set clique_id = null;
select isnt((select clique_id from public.posts where body = 'hey clique'), null, 'members cannot move posts');

-- Cy, a stranger
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}';
select is((select count(*)::int from public.clique_members where status = 'pending'), 0, 'requests are private');
select is((select count(*)::int from public.places_feed()), 0, 'the places feed is only your places');

-- Ava runs things
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
update public.clique_members set status = 'member' where status = 'pending';
select is((select member_count from public.cliques where slug = 't-ask'), 2, 'the leader approves requests');
select throws_ok(
  $$update public.posts set clique_id = (select id from public.cliques where slug = 't-ask') where body = 'hey clique'$$,
  '42501', null, 'the leader cannot move a post to another Clique');
select throws_ok($$update public.posts set body = 'edited' where body = 'hey clique'$$, '42501', null, 'the leader cannot rewrite a post');
update public.posts set clique_id = null where body = 'hey clique';
select is((select count(*)::int from public.posts where body = 'hey clique' and clique_id is null), 1, 'the leader takes a post out, and it survives');
update public.clique_members set status = 'removed' where profile_id::text like '%0b';
select is((select member_count from public.cliques where slug = 't-open'), 1, 'removing someone lowers the count');

-- Bo can't walk back in until Ava lifts it
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
delete from public.clique_members where profile_id::text like '%0b';
select throws_ok(
  $$insert into public.clique_members (clique_id) select id from public.cliques where slug = 't-open'$$,
  '23505', null, 'removed people cannot rejoin');
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
delete from public.clique_members where status = 'removed';
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select lives_ok(
  $$insert into public.clique_members (clique_id) select id from public.cliques where slug = 't-open'$$,
  'they can once the leader lifts it');
select lives_ok($$delete from public.clique_members where profile_id = '00000000-0000-0000-0000-00000000000b'$$, 'members can leave');

-- Blocks
select throws_ok(
  $$insert into public.posts (kind, body, block_id) select 'words', 'x', id from public.blocks where slug = 'atlanta'$$,
  '42501', null, 'only reps post on a block');
insert into public.block_reps (block_id) select id from public.blocks where slug in ('atlanta', 'howard-university', 'houston');
select is((select rep_count from public.blocks where slug = 'atlanta'), 1, 'repping counts');
select throws_ok(
  $$insert into public.block_reps (block_id) select id from public.blocks where slug = 'chicago'$$,
  'P0003', null, 'three blocks at most');
select lives_ok(
  $$insert into public.posts (kind, body, block_id) select 'words', 'a town', id from public.blocks where slug = 'atlanta'$$,
  'reps post on their block');
select throws_ok(
  $$insert into public.posts (kind, body, block_id, clique_id) select 'words', 'x', b.id, c.id from public.blocks b, public.cliques c where b.slug = 'atlanta' and c.slug = 't-open'$$,
  null, null, 'a post lives in one place');
select throws_ok($$insert into public.blocks (slug, kind, name, place) values ('x', 'city', 'X', 'X')$$, '42501', null, 'neighbors cannot add blocks');
delete from public.block_reps where block_id = (select id from public.blocks where slug = 'atlanta');
select is((select rep_count from public.blocks where slug = 'atlanta'), 0, 'stopping lowers the count');

-- Ava closes a Clique
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
insert into public.posts (kind, body, clique_id) select 'words', 'last words', id from public.cliques where slug = 't-open';
select lives_ok($$delete from public.cliques where slug = 't-open'$$, 'the leader deletes the Clique');
select is((select count(*)::int from public.posts where body = 'last words'), 1, 'its posts stay on their cribs');

select * from finish();
rollback;
