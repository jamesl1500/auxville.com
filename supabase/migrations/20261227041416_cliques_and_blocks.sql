-- Cliques (groups) and blocks (city and HBCU pages).
-- Both are public to read. Only a Clique's members, or a block's reps, can post there.

-- Blocks --------------------------------------------------------------------

-- Auxville runs the list of blocks, so neighbors can read it but not change it.
create table public.blocks (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind text not null check (kind in ('city', 'hbcu')),
  name text not null,
  place text not null,
  -- Nicknames and initials that search should find, such as FAMU or ATL.
  aka text not null default '',
  rep_count int not null default 0,
  created_at timestamptz not null default now()
);

create table public.block_reps (
  block_id uuid not null references public.blocks (id) on delete cascade,
  profile_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (block_id, profile_id)
);
create index block_reps_profile_idx on public.block_reps (profile_id);

-- Cliques -------------------------------------------------------------------

create table public.cliques (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 50),
  about text not null default '' check (char_length(about) <= 1000),
  join_mode text not null default 'open' check (join_mode in ('open', 'ask')),
  block_id uuid references public.blocks (id) on delete set null,
  photo_path text
    check (photo_path like owner_id::text || '/%' and char_length(photo_path) <= 200),
  theme jsonb not null default '{}'::jsonb
    check (jsonb_typeof(theme) = 'object' and octet_length(theme::text) <= 4000),
  member_count int not null default 0,
  created_at timestamptz not null default now()
);
create index cliques_owner_idx on public.cliques (owner_id);
create index cliques_block_idx on public.cliques (block_id);

create table public.clique_members (
  clique_id uuid not null references public.cliques (id) on delete cascade,
  profile_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- 'removed' rows stay, so someone the leader put out can't walk back in.
  status text not null default 'pending' check (status in ('pending', 'member', 'removed')),
  created_at timestamptz not null default now(),
  primary key (clique_id, profile_id)
);
create index clique_members_profile_idx on public.clique_members (profile_id, status);

-- Posts can live in one place. They stay on their author's crib either way.
alter table public.posts
  add column clique_id uuid references public.cliques (id) on delete set null,
  add column block_id uuid references public.blocks (id) on delete set null,
  add constraint posts_one_place check (num_nonnulls(clique_id, block_id) <= 1);
create index posts_clique_idx on public.posts (clique_id, created_at desc);
create index posts_block_idx on public.posts (block_id, created_at desc);

-- Functions and triggers ----------------------------------------------------

-- The Clique decides how someone comes in, whatever the request says.
create function private.set_clique_member_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select case when c.owner_id = new.profile_id or c.join_mode = 'open'
              then 'member' else 'pending' end
  into new.status
  from public.cliques c where c.id = new.clique_id;
  return new;
end $$;

create trigger on_clique_member_insert
  before insert on public.clique_members
  for each row execute function private.set_clique_member_status();

create function private.add_clique_owner() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.clique_members (clique_id, profile_id) values (new.id, new.owner_id);
  return new;
end $$;

create trigger on_clique_created
  after insert on public.cliques
  for each row execute function private.add_clique_owner();

create function private.count_clique_members() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  delta int := 0;
begin
  if tg_op <> 'INSERT' and old.status = 'member' then delta := delta - 1; end if;
  if tg_op <> 'DELETE' and new.status = 'member' then delta := delta + 1; end if;
  if delta <> 0 then
    update public.cliques set member_count = member_count + delta
    where id = coalesce(new.clique_id, old.clique_id);
  end if;
  return null;
end $$;

create trigger on_clique_member_change
  after insert or update or delete on public.clique_members
  for each row execute function private.count_clique_members();

create function private.count_block_reps() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.blocks
  set rep_count = rep_count + case tg_op when 'INSERT' then 1 else -1 end
  where id = coalesce(new.block_id, old.block_id);
  return null;
end $$;

create trigger on_block_rep_change
  after insert or delete on public.block_reps
  for each row execute function private.count_block_reps();

-- Three blocks: where you're from, where you're at and where you went to school.
create function private.limit_block_reps() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- One at a time per neighbor, so two quick taps can't both slip under the limit.
  perform pg_advisory_xact_lock(hashtextextended('block_reps:' || new.profile_id::text, 0));
  if (select count(*) from public.block_reps where profile_id = new.profile_id) >= 3 then
    raise exception 'block limit reached' using errcode = 'P0003';
  end if;
  return new;
end $$;

create trigger on_block_rep_insert
  before insert on public.block_reps
  for each row execute function private.limit_block_reps();

-- Posts from the caller's Cliques and blocks, newest first.
create function public.places_feed(before timestamptz default null, max_rows int default 20)
returns setof public.posts
language sql stable security invoker set search_path = '' as $$
  select p.*
  from public.posts p
  where (before is null or p.created_at < before)
    and (
      p.clique_id in (
        select m.clique_id from public.clique_members m
        where m.profile_id = (select auth.uid()) and m.status = 'member'
      )
      or p.block_id in (
        select r.block_id from public.block_reps r where r.profile_id = (select auth.uid())
      )
    )
  order by p.created_at desc
  limit least(max_rows, 50)
$$;

revoke all on function public.places_feed(timestamptz, int) from public, anon;
grant execute on function public.places_feed(timestamptz, int) to authenticated;

-- Grants --------------------------------------------------------------------

revoke all on public.blocks, public.block_reps, public.cliques, public.clique_members
  from anon, authenticated;
grant select on public.blocks, public.block_reps, public.cliques, public.clique_members
  to anon, authenticated;
grant insert (block_id), delete on public.block_reps to authenticated;
grant insert (slug, name, about, join_mode, block_id, theme),
  update (name, about, join_mode, block_id, photo_path, theme),
  delete on public.cliques to authenticated;
grant insert (clique_id), update (status), delete on public.clique_members to authenticated;
grant insert (clique_id, block_id), update (clique_id) on public.posts to authenticated;
grant all on public.blocks, public.block_reps, public.cliques, public.clique_members
  to service_role;

-- Row level security ---------------------------------------------------------

alter table public.blocks enable row level security;
alter table public.block_reps enable row level security;
alter table public.cliques enable row level security;
alter table public.clique_members enable row level security;

create policy "Blocks are public" on public.blocks for select using (true);

create policy "Reps are public" on public.block_reps for select using (true);
create policy "Neighbors rep blocks as themselves" on public.block_reps for insert to authenticated
  with check (profile_id = (select auth.uid()));
create policy "Neighbors stop repping a block" on public.block_reps for delete to authenticated
  using (profile_id = (select auth.uid()));

create policy "Cliques are public" on public.cliques for select using (true);
create policy "Neighbors start Cliques" on public.cliques for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "Leaders edit their Clique" on public.cliques for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "Leaders delete their Clique" on public.cliques for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy "Members are public, requests are private" on public.clique_members for select
  using (
    status = 'member'
    or profile_id = (select auth.uid())
    or exists (
      select 1 from public.cliques c where c.id = clique_id and c.owner_id = (select auth.uid())
    )
  );
create policy "Neighbors join as themselves" on public.clique_members for insert to authenticated
  with check (profile_id = (select auth.uid()));
-- To let someone back in, the leader deletes the row, and that person chooses whether to return.
create policy "Leaders let people in and put them out" on public.clique_members
  for update to authenticated
  using (
    status <> 'removed'
    and profile_id <> (select auth.uid())
    and exists (
      select 1 from public.cliques c where c.id = clique_id and c.owner_id = (select auth.uid())
    )
  )
  with check (status in ('member', 'removed'));
-- A leader can't leave their own Clique. They delete it instead.
create policy "Members leave, leaders turn people down" on public.clique_members
  for delete to authenticated
  using (
    case when exists (
      select 1 from public.cliques c where c.id = clique_id and c.owner_id = (select auth.uid())
    )
    then profile_id <> (select auth.uid())
    else profile_id = (select auth.uid()) and status <> 'removed'
    end
  );

-- Restrictive, so it narrows every other insert policy on posts instead of adding a way around.
create policy "Only members and reps post in a place" on public.posts
  as restrictive for insert to authenticated
  with check (
    (clique_id is null or exists (
      select 1 from public.clique_members m
      where m.clique_id = posts.clique_id
        and m.profile_id = (select auth.uid())
        and m.status = 'member'
    ))
    and (block_id is null or exists (
      select 1 from public.block_reps r
      where r.block_id = posts.block_id and r.profile_id = (select auth.uid())
    ))
  );
-- The post stays on its author's crib. The leader can only take it out of the Clique.
create policy "Leaders take posts out of their Clique" on public.posts for update to authenticated
  using (exists (
    select 1 from public.cliques c where c.id = clique_id and c.owner_id = (select auth.uid())
  ))
  with check (clique_id is null);

-- The first blocks -----------------------------------------------------------

insert into public.blocks (slug, kind, name, place, aka) values
  ('atlanta', 'city', 'Atlanta', 'Georgia', 'ATL'),
  ('augusta', 'city', 'Augusta', 'Georgia', ''),
  ('austin', 'city', 'Austin', 'Texas', 'ATX'),
  ('baltimore', 'city', 'Baltimore', 'Maryland', 'Bmore'),
  ('baton-rouge', 'city', 'Baton Rouge', 'Louisiana', ''),
  ('birmingham', 'city', 'Birmingham', 'Alabama', ''),
  ('boston', 'city', 'Boston', 'Massachusetts', ''),
  ('bronx', 'city', 'Bronx', 'New York', 'NYC BX'),
  ('brooklyn', 'city', 'Brooklyn', 'New York', 'NYC BK'),
  ('buffalo', 'city', 'Buffalo', 'New York', ''),
  ('charleston', 'city', 'Charleston', 'South Carolina', ''),
  ('charlotte', 'city', 'Charlotte', 'North Carolina', 'CLT'),
  ('chicago', 'city', 'Chicago', 'Illinois', 'Chi'),
  ('cincinnati', 'city', 'Cincinnati', 'Ohio', ''),
  ('cleveland', 'city', 'Cleveland', 'Ohio', ''),
  ('columbia', 'city', 'Columbia', 'South Carolina', ''),
  ('columbus', 'city', 'Columbus', 'Ohio', ''),
  ('compton', 'city', 'Compton', 'California', ''),
  ('dallas', 'city', 'Dallas', 'Texas', 'DFW'),
  ('denver', 'city', 'Denver', 'Colorado', ''),
  ('detroit', 'city', 'Detroit', 'Michigan', ''),
  ('durham', 'city', 'Durham', 'North Carolina', ''),
  ('flint', 'city', 'Flint', 'Michigan', ''),
  ('fort-worth', 'city', 'Fort Worth', 'Texas', 'DFW'),
  ('gary', 'city', 'Gary', 'Indiana', ''),
  ('greensboro', 'city', 'Greensboro', 'North Carolina', ''),
  ('harlem', 'city', 'Harlem', 'New York', 'NYC'),
  ('houston', 'city', 'Houston', 'Texas', 'HTX H-Town'),
  ('indianapolis', 'city', 'Indianapolis', 'Indiana', 'Indy'),
  ('inglewood', 'city', 'Inglewood', 'California', ''),
  ('jackson', 'city', 'Jackson', 'Mississippi', ''),
  ('jacksonville', 'city', 'Jacksonville', 'Florida', 'Duval'),
  ('kansas-city', 'city', 'Kansas City', 'Missouri', 'KC'),
  ('las-vegas', 'city', 'Las Vegas', 'Nevada', ''),
  ('little-rock', 'city', 'Little Rock', 'Arkansas', ''),
  ('long-beach', 'city', 'Long Beach', 'California', 'LBC'),
  ('los-angeles', 'city', 'Los Angeles', 'California', 'LA'),
  ('louisville', 'city', 'Louisville', 'Kentucky', ''),
  ('memphis', 'city', 'Memphis', 'Tennessee', ''),
  ('miami', 'city', 'Miami', 'Florida', ''),
  ('milwaukee', 'city', 'Milwaukee', 'Wisconsin', 'MKE'),
  ('minneapolis', 'city', 'Minneapolis', 'Minnesota', 'Twin Cities'),
  ('mobile', 'city', 'Mobile', 'Alabama', ''),
  ('montgomery', 'city', 'Montgomery', 'Alabama', ''),
  ('nashville', 'city', 'Nashville', 'Tennessee', ''),
  ('new-orleans', 'city', 'New Orleans', 'Louisiana', 'NOLA'),
  ('newark', 'city', 'Newark', 'New Jersey', ''),
  ('norfolk', 'city', 'Norfolk', 'Virginia', '757'),
  ('oakland', 'city', 'Oakland', 'California', 'The Town'),
  ('oklahoma-city', 'city', 'Oklahoma City', 'Oklahoma', 'OKC'),
  ('omaha', 'city', 'Omaha', 'Nebraska', ''),
  ('orlando', 'city', 'Orlando', 'Florida', ''),
  ('philadelphia', 'city', 'Philadelphia', 'Pennsylvania', 'Philly'),
  ('phoenix', 'city', 'Phoenix', 'Arizona', ''),
  ('pittsburgh', 'city', 'Pittsburgh', 'Pennsylvania', ''),
  ('portland', 'city', 'Portland', 'Oregon', ''),
  ('queens', 'city', 'Queens', 'New York', 'NYC'),
  ('raleigh', 'city', 'Raleigh', 'North Carolina', ''),
  ('richmond', 'city', 'Richmond', 'Virginia', 'RVA'),
  ('sacramento', 'city', 'Sacramento', 'California', ''),
  ('san-antonio', 'city', 'San Antonio', 'Texas', ''),
  ('san-diego', 'city', 'San Diego', 'California', ''),
  ('san-francisco', 'city', 'San Francisco', 'California', 'SF'),
  ('savannah', 'city', 'Savannah', 'Georgia', ''),
  ('seattle', 'city', 'Seattle', 'Washington', ''),
  ('shreveport', 'city', 'Shreveport', 'Louisiana', ''),
  ('st-louis', 'city', 'St. Louis', 'Missouri', 'STL'),
  ('tallahassee', 'city', 'Tallahassee', 'Florida', ''),
  ('tampa', 'city', 'Tampa', 'Florida', ''),
  ('tulsa', 'city', 'Tulsa', 'Oklahoma', 'Greenwood'),
  ('washington-dc', 'city', 'Washington, DC', 'District of Columbia', 'DMV Chocolate City'),
  ('accra', 'city', 'Accra', 'Ghana', ''),
  ('bridgetown', 'city', 'Bridgetown', 'Barbados', ''),
  ('johannesburg', 'city', 'Johannesburg', 'South Africa', 'Joburg'),
  ('kingston', 'city', 'Kingston', 'Jamaica', ''),
  ('lagos', 'city', 'Lagos', 'Nigeria', ''),
  ('london', 'city', 'London', 'United Kingdom', ''),
  ('nairobi', 'city', 'Nairobi', 'Kenya', ''),
  ('paris', 'city', 'Paris', 'France', ''),
  ('port-au-prince', 'city', 'Port-au-Prince', 'Haiti', ''),
  ('port-of-spain', 'city', 'Port of Spain', 'Trinidad and Tobago', ''),
  ('salvador', 'city', 'Salvador', 'Brazil', 'Bahia'),
  ('toronto', 'city', 'Toronto', 'Canada', ''),
  ('alabama-a-and-m-university', 'hbcu', 'Alabama A&M University', 'Normal, AL', 'AAMU'),
  ('alabama-state-university', 'hbcu', 'Alabama State University', 'Montgomery, AL', 'ASU Bama State'),
  ('albany-state-university', 'hbcu', 'Albany State University', 'Albany, GA', 'ASU'),
  ('alcorn-state-university', 'hbcu', 'Alcorn State University', 'Lorman, MS', 'Alcorn'),
  ('allen-university', 'hbcu', 'Allen University', 'Columbia, SC', ''),
  ('american-baptist-college', 'hbcu', 'American Baptist College', 'Nashville, TN', 'ABC'),
  ('arkansas-baptist-college', 'hbcu', 'Arkansas Baptist College', 'Little Rock, AR', 'ABC'),
  ('barber-scotia-college', 'hbcu', 'Barber-Scotia College', 'Concord, NC', ''),
  ('benedict-college', 'hbcu', 'Benedict College', 'Columbia, SC', ''),
  ('bennett-college', 'hbcu', 'Bennett College', 'Greensboro, NC', 'Bennett Belles'),
  ('bethune-cookman-university', 'hbcu', 'Bethune-Cookman University', 'Daytona Beach, FL', 'BCU B-CU'),
  ('bishop-state-community-college', 'hbcu', 'Bishop State Community College', 'Mobile, AL', ''),
  ('bluefield-state-university', 'hbcu', 'Bluefield State University', 'Bluefield, WV', ''),
  ('bowie-state-university', 'hbcu', 'Bowie State University', 'Bowie, MD', 'BSU'),
  ('central-state-university', 'hbcu', 'Central State University', 'Wilberforce, OH', 'CSU'),
  ('cheyney-university-of-pennsylvania', 'hbcu', 'Cheyney University of Pennsylvania', 'Cheyney, PA', ''),
  ('claflin-university', 'hbcu', 'Claflin University', 'Orangeburg, SC', ''),
  ('clark-atlanta-university', 'hbcu', 'Clark Atlanta University', 'Atlanta, GA', 'CAU AUC'),
  ('clinton-college', 'hbcu', 'Clinton College', 'Rock Hill, SC', ''),
  ('coahoma-community-college', 'hbcu', 'Coahoma Community College', 'Clarksdale, MS', ''),
  ('coppin-state-university', 'hbcu', 'Coppin State University', 'Baltimore, MD', ''),
  ('delaware-state-university', 'hbcu', 'Delaware State University', 'Dover, DE', 'DSU DelState'),
  ('denmark-technical-college', 'hbcu', 'Denmark Technical College', 'Denmark, SC', ''),
  ('dillard-university', 'hbcu', 'Dillard University', 'New Orleans, LA', ''),
  ('edward-waters-university', 'hbcu', 'Edward Waters University', 'Jacksonville, FL', 'EWU'),
  ('elizabeth-city-state-university', 'hbcu', 'Elizabeth City State University', 'Elizabeth City, NC', 'ECSU'),
  ('fayetteville-state-university', 'hbcu', 'Fayetteville State University', 'Fayetteville, NC', 'FSU'),
  ('fisk-university', 'hbcu', 'Fisk University', 'Nashville, TN', ''),
  ('florida-a-and-m-university', 'hbcu', 'Florida A&M University', 'Tallahassee, FL', 'FAMU'),
  ('florida-memorial-university', 'hbcu', 'Florida Memorial University', 'Miami Gardens, FL', 'FMU'),
  ('fort-valley-state-university', 'hbcu', 'Fort Valley State University', 'Fort Valley, GA', 'FVSU'),
  ('gadsden-state-community-college', 'hbcu', 'Gadsden State Community College', 'Gadsden, AL', ''),
  ('grambling-state-university', 'hbcu', 'Grambling State University', 'Grambling, LA', 'GSU Gram'),
  ('hampton-university', 'hbcu', 'Hampton University', 'Hampton, VA', 'HU'),
  ('harris-stowe-state-university', 'hbcu', 'Harris-Stowe State University', 'St. Louis, MO', 'HSSU'),
  ('hinds-community-college-at-utica', 'hbcu', 'Hinds Community College at Utica', 'Utica, MS', 'Utica Junior College'),
  ('howard-university', 'hbcu', 'Howard University', 'Washington, DC', 'HU'),
  ('huston-tillotson-university', 'hbcu', 'Huston-Tillotson University', 'Austin, TX', 'HT'),
  ('interdenominational-theological-center', 'hbcu', 'Interdenominational Theological Center', 'Atlanta, GA', 'ITC AUC'),
  ('j-f-drake-state-community-and-technical-college', 'hbcu', 'J. F. Drake State Community and Technical College', 'Huntsville, AL', ''),
  ('jackson-state-university', 'hbcu', 'Jackson State University', 'Jackson, MS', 'JSU'),
  ('jarvis-christian-university', 'hbcu', 'Jarvis Christian University', 'Hawkins, TX', ''),
  ('johnson-c-smith-university', 'hbcu', 'Johnson C. Smith University', 'Charlotte, NC', 'JCSU'),
  ('kentucky-state-university', 'hbcu', 'Kentucky State University', 'Frankfort, KY', 'KSU KYSU'),
  ('knoxville-college', 'hbcu', 'Knoxville College', 'Knoxville, TN', ''),
  ('lane-college', 'hbcu', 'Lane College', 'Jackson, TN', ''),
  ('langston-university', 'hbcu', 'Langston University', 'Langston, OK', ''),
  ('lawson-state-community-college', 'hbcu', 'Lawson State Community College', 'Birmingham, AL', ''),
  ('lemoyne-owen-college', 'hbcu', 'LeMoyne-Owen College', 'Memphis, TN', 'LOC'),
  ('lincoln-university', 'hbcu', 'Lincoln University', 'Lincoln University, PA', 'LU'),
  ('lincoln-university-of-missouri', 'hbcu', 'Lincoln University of Missouri', 'Jefferson City, MO', 'LU'),
  ('livingstone-college', 'hbcu', 'Livingstone College', 'Salisbury, NC', ''),
  ('meharry-medical-college', 'hbcu', 'Meharry Medical College', 'Nashville, TN', ''),
  ('miles-college', 'hbcu', 'Miles College', 'Fairfield, AL', ''),
  ('mississippi-valley-state-university', 'hbcu', 'Mississippi Valley State University', 'Itta Bena, MS', 'MVSU Valley'),
  ('morehouse-college', 'hbcu', 'Morehouse College', 'Atlanta, GA', 'AUC'),
  ('morehouse-school-of-medicine', 'hbcu', 'Morehouse School of Medicine', 'Atlanta, GA', 'MSM AUC'),
  ('morgan-state-university', 'hbcu', 'Morgan State University', 'Baltimore, MD', 'MSU'),
  ('morris-brown-college', 'hbcu', 'Morris Brown College', 'Atlanta, GA', 'MBC AUC'),
  ('morris-college', 'hbcu', 'Morris College', 'Sumter, SC', ''),
  ('norfolk-state-university', 'hbcu', 'Norfolk State University', 'Norfolk, VA', 'NSU'),
  ('north-carolina-a-and-t-state-university', 'hbcu', 'North Carolina A&T State University', 'Greensboro, NC', 'NCAT NC A&T Aggies'),
  ('north-carolina-central-university', 'hbcu', 'North Carolina Central University', 'Durham, NC', 'NCCU'),
  ('oakwood-university', 'hbcu', 'Oakwood University', 'Huntsville, AL', ''),
  ('paine-college', 'hbcu', 'Paine College', 'Augusta, GA', ''),
  ('paul-quinn-college', 'hbcu', 'Paul Quinn College', 'Dallas, TX', 'PQC'),
  ('payne-theological-seminary', 'hbcu', 'Payne Theological Seminary', 'Wilberforce, OH', ''),
  ('philander-smith-university', 'hbcu', 'Philander Smith University', 'Little Rock, AR', ''),
  ('prairie-view-a-and-m-university', 'hbcu', 'Prairie View A&M University', 'Prairie View, TX', 'PVAMU PV'),
  ('rust-college', 'hbcu', 'Rust College', 'Holly Springs, MS', ''),
  ('saint-augustines-university', 'hbcu', 'Saint Augustine''s University', 'Raleigh, NC', 'SAU St. Aug'),
  ('savannah-state-university', 'hbcu', 'Savannah State University', 'Savannah, GA', 'SSU'),
  ('selma-university', 'hbcu', 'Selma University', 'Selma, AL', ''),
  ('shaw-university', 'hbcu', 'Shaw University', 'Raleigh, NC', ''),
  ('shelton-state-community-college', 'hbcu', 'Shelton State Community College', 'Tuscaloosa, AL', ''),
  ('shorter-college', 'hbcu', 'Shorter College', 'North Little Rock, AR', ''),
  ('simmons-college-of-kentucky', 'hbcu', 'Simmons College of Kentucky', 'Louisville, KY', ''),
  ('south-carolina-state-university', 'hbcu', 'South Carolina State University', 'Orangeburg, SC', 'SCSU'),
  ('southern-university-and-a-and-m-college', 'hbcu', 'Southern University and A&M College', 'Baton Rouge, LA', 'SU Jaguars'),
  ('southern-university-at-new-orleans', 'hbcu', 'Southern University at New Orleans', 'New Orleans, LA', 'SUNO'),
  ('southern-university-at-shreveport', 'hbcu', 'Southern University at Shreveport', 'Shreveport, LA', 'SUSLA'),
  ('southwestern-christian-college', 'hbcu', 'Southwestern Christian College', 'Terrell, TX', ''),
  ('spelman-college', 'hbcu', 'Spelman College', 'Atlanta, GA', 'AUC'),
  ('st-philips-college', 'hbcu', 'St. Philip''s College', 'San Antonio, TX', ''),
  ('stillman-college', 'hbcu', 'Stillman College', 'Tuscaloosa, AL', ''),
  ('talladega-college', 'hbcu', 'Talladega College', 'Talladega, AL', ''),
  ('tennessee-state-university', 'hbcu', 'Tennessee State University', 'Nashville, TN', 'TSU'),
  ('texas-college', 'hbcu', 'Texas College', 'Tyler, TX', ''),
  ('texas-southern-university', 'hbcu', 'Texas Southern University', 'Houston, TX', 'TSU TXSU'),
  ('tougaloo-college', 'hbcu', 'Tougaloo College', 'Tougaloo, MS', ''),
  ('trenholm-state-community-college', 'hbcu', 'Trenholm State Community College', 'Montgomery, AL', ''),
  ('tuskegee-university', 'hbcu', 'Tuskegee University', 'Tuskegee, AL', ''),
  ('university-of-arkansas-at-pine-bluff', 'hbcu', 'University of Arkansas at Pine Bluff', 'Pine Bluff, AR', 'UAPB'),
  ('university-of-maryland-eastern-shore', 'hbcu', 'University of Maryland Eastern Shore', 'Princess Anne, MD', 'UMES'),
  ('university-of-the-district-of-columbia', 'hbcu', 'University of the District of Columbia', 'Washington, DC', 'UDC'),
  ('university-of-the-virgin-islands', 'hbcu', 'University of the Virgin Islands', 'US Virgin Islands', 'UVI'),
  ('virginia-state-university', 'hbcu', 'Virginia State University', 'Petersburg, VA', 'VSU'),
  ('virginia-union-university', 'hbcu', 'Virginia Union University', 'Richmond, VA', 'VUU'),
  ('virginia-university-of-lynchburg', 'hbcu', 'Virginia University of Lynchburg', 'Lynchburg, VA', 'VUL'),
  ('voorhees-university', 'hbcu', 'Voorhees University', 'Denmark, SC', ''),
  ('west-virginia-state-university', 'hbcu', 'West Virginia State University', 'Institute, WV', 'WVSU'),
  ('wilberforce-university', 'hbcu', 'Wilberforce University', 'Wilberforce, OH', ''),
  ('wiley-university', 'hbcu', 'Wiley University', 'Marshall, TX', ''),
  ('winston-salem-state-university', 'hbcu', 'Winston-Salem State University', 'Winston-Salem, NC', 'WSSU'),
  ('xavier-university-of-louisiana', 'hbcu', 'Xavier University of Louisiana', 'New Orleans, LA', 'XULA');
