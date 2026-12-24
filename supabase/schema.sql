-- The Quiet Garden on Supabase: tables, checks, who may do what, and live updates.
--
-- Paste the whole file into the SQL editor of a project and run it. It can be run again at any
-- time. It never removes a plant or changes what is written on one, and it either finishes or
-- leaves everything as it was. It also upgrades older gardens: rows from before there were zones
-- keep their place on the Sunny Lawn, just as the app does for gardens saved in the browser, and
-- plants from before visitors signed in wait for the browser that planted them.
--
-- Columns are the snake_case versions of the fields in src/lib/types.ts. Times stay epoch
-- milliseconds, hence bigint.

begin;

-- ---- Tables ----

create table if not exists public.plants (
  id text primary key,
  zone_id text,
  slot_index integer,
  owner_key text not null,
  owner_name text not null check (char_length(owner_name) between 1 and 24),
  type text not null,
  note text not null default '' check (char_length(note) <= 80),
  stage smallint not null default 0 check (stage between 0 and 3),
  planted_at bigint not null,
  last_grew_at bigint,
  growth_banked boolean not null default false,
  last_watered_at bigint,
  last_watered_by_key text,
  last_watered_by_name text
);

create table if not exists public.weather (
  id boolean primary key default true check (id), -- allows exactly one row
  raining boolean not null default false,
  last_soak_at bigint
);
insert into public.weather default values on conflict do nothing;

-- ---- From spots to zones ----

alter table public.plants add column if not exists zone_id text;
alter table public.plants add column if not exists slot_index integer;

do $$
begin
  if exists (
    select from information_schema.columns
    where table_schema = 'public' and table_name = 'plants' and column_name = 'spot_id'
  ) then
    -- "spot-01" to "spot-18" were the places on what is now the lawn, counted from 1.
    update public.plants
      set zone_id = 'lawn', slot_index = substring(spot_id from '^spot-(\d{1,4})$')::integer - 1
      where zone_id is null and spot_id ~ '^spot-0*[1-9]\d{0,2}$';

    -- Anything else gets the next places below those that are taken.
    with places as (
      select
        id,
        row_number() over (order by planted_at, id)
          + (select coalesce(max(slot_index), -1) from public.plants where zone_id = 'lawn') as place
      from public.plants
      where zone_id is null
    )
    update public.plants
      set zone_id = 'lawn', slot_index = places.place
      from places
      where plants.id = places.id;

    alter table public.plants drop column spot_id;
  end if;
end $$;

alter table public.plants alter column zone_id set not null;
alter table public.plants alter column slot_index set not null;

-- ---- Checks ----

-- Dropped and made again, so that running this file after adding a plant or a zone updates them.
-- Keep them in step with PLANT_TYPES and ZONE_IDS in src/lib/types.ts.
alter table public.plants drop constraint if exists plants_type_check;
alter table public.plants add constraint plants_type_check check (type in (
  'fern', 'succulent', 'wildflower', 'mushroom',
  'sunflower', 'daisy', 'waterlily', 'orchid',
  'tomato', 'eggplant', 'chili', 'kangkong',
  'calamansi', 'strawberry', 'mango_tree', 'cherry_blossom'
));

alter table public.plants drop constraint if exists plants_zone_id_check;
alter table public.plants add constraint plants_zone_id_check check (zone_id in (
  'lawn', 'pond', 'pergola', 'hydroponics', 'orchard'
));

-- There is no highest slot: a zone grows for as long as people keep joining.
alter table public.plants drop constraint if exists plants_slot_index_check;
alter table public.plants add constraint plants_slot_index_check check (slot_index >= 0);

-- Two people can never claim the same place: the second insert fails with error 23505, which
-- the app shows as "Someone just planted here".
create unique index if not exists plants_zone_slot_key on public.plants (zone_id, slot_index);

-- ---- Who may do what ----

-- Visitors sign in without noticing (Supabase anonymous sign-in) when they first plant something.
-- owner_key and last_watered_by_key then hold the id of their account. Plants from before that
-- have the key their owner's browser made up, such as "visitor-1b9d...", until that browser comes
-- back and claim_plants puts the account in its place.

-- People who may read every note and name. Being in here is the only thing that makes a keeper;
-- the README shows how to add yourself.
create table if not exists public.keepers (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- One number that goes up whenever the garden changes. Browsers listen to this table instead of
-- the plants, so live updates cannot carry a note, a name or a key.
create table if not exists public.garden_pulse (
  id boolean primary key default true check (id), -- allows exactly one row
  beats bigint not null default 0
);
insert into public.garden_pulse default values on conflict do nothing;

alter table public.plants enable row level security;
alter table public.weather enable row level security;
alter table public.keepers enable row level security;
alter table public.garden_pulse enable row level security;

-- From when anyone could change anything.
drop policy if exists "try-out" on public.plants;
drop policy if exists "try-out" on public.weather;

-- The browser cannot touch these tables. The functions below are the only way in, and each of
-- them checks who is asking. New tables on Supabase come with every right, so take those away.
revoke all on public.plants, public.weather, public.keepers, public.garden_pulse
  from public, anon, authenticated;

-- Nothing private in these two: is it raining, and how often did something change.
grant select on public.weather, public.garden_pulse to anon, authenticated;
drop policy if exists "everyone may look" on public.weather;
create policy "everyone may look" on public.weather
  for select to anon, authenticated using (true);
drop policy if exists "everyone may look" on public.garden_pulse;
create policy "everyone may look" on public.garden_pulse
  for select to anon, authenticated using (true);

-- ---- Looking ----

create or replace function public.is_keeper() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select from public.keepers where user_id = (select auth.uid()))
$$;

-- Every plant, for everyone. Names and notes only come along with the caller's own plants.
-- One JSON value instead of rows, because the API cuts a list of rows off at 1000.
create or replace function public.garden_view() returns jsonb
language sql stable security definer set search_path = ''
as $$
  with seen as (
    select
      plants.*,
      coalesce(owner_key = (select auth.uid())::text, false) as mine,
      coalesce(last_watered_by_key = (select auth.uid())::text, false) as watered_by_me
    from public.plants
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', id,
        'zone_id', zone_id,
        'slot_index', slot_index,
        'type', type,
        'stage', stage,
        'planted_at', planted_at,
        'last_grew_at', last_grew_at,
        'growth_banked', growth_banked,
        'last_watered_at', last_watered_at,
        'mine', mine,
        'watered_by_me', watered_by_me,
        'owner_name', case when mine then owner_name end,
        'note', case when mine then note end
      )
      order by planted_at, id
    ),
    '[]'::jsonb
  )
  from seen
$$;

-- What is written on every tag, for the keeper only.
create or replace function public.keeper_tags() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_keeper() then
    raise exception 'Only the keeper can read every tag.' using errcode = 'QG003';
  end if;
  return (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', id,
          'owner_name', owner_name,
          'note', note,
          'last_watered_by_name', last_watered_by_name,
          'watered_by_me', coalesce(last_watered_by_key = (select auth.uid())::text, false)
        )
      ),
      '[]'::jsonb
    )
    from public.plants
  );
end;
$$;

-- ---- Planting, watering, writing, removing ----

create or replace function public.garden_now() returns bigint
language sql volatile set search_path = ''
as $$
  select floor(extract(epoch from clock_timestamp()) * 1000)::bigint
$$;

create or replace function public.plant_seed(
  p_id text,
  p_zone_id text,
  p_slot_index integer,
  p_type text,
  p_owner_name text,
  p_note text
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  visitor constant text := (select auth.uid())::text;
  furthest bigint;
  growing bigint;
begin
  -- Two seeds planted at the same moment wait for each other here, or both would count one plant.
  perform pg_advisory_xact_lock(hashtextextended('quiet-garden:' || visitor, 0));

  -- Keep in step with MAX_PLANTS_PER_DEVICE in src/lib/visitorRules.ts.
  if (select count(*) from public.plants where owner_key = visitor) >= 2 then
    raise exception 'This visitor already has two plants.' using errcode = 'QG002';
  end if;

  if p_id !~ '^plant-[0-9a-z-]{8,64}$' then
    raise exception 'That is not an id for a plant.' using errcode = 'QG004';
  end if;

  -- The page draws the ground down to the last plant, so one that is planted a mile away would
  -- leave everybody scrolling. New ground depends on how many plants there are and not on where the
  -- last one is, or somebody could push the edge out by planting there again and again. The other
  -- two numbers are the places in the scene and the rest of the last row of six. Together they
  -- allow a little more than src/lib/slots.ts ever offers: a visitor who takes out a plant to put
  -- another in a place they chose before still gets that place.
  select coalesce(max(slot_index), -1), count(*) into furthest, growing
    from public.plants where zone_id = p_zone_id;
  if p_slot_index >= greatest(18, (furthest / 6 + 1) * 6, growing * 5 / 4 + 12) then
    raise exception 'The garden does not reach that far yet.' using errcode = 'QG004';
  end if;

  insert into public.plants
    (id, zone_id, slot_index, owner_key, owner_name, type, note, planted_at)
  values (
    p_id, p_zone_id, p_slot_index, visitor, btrim(p_owner_name), p_type,
    btrim(coalesce(p_note, '')), public.garden_now()
  );
end;
$$;

-- What a drink does to a plant. The same rules as waterPlant in src/lib/gardenRules.ts, and a
-- test compares the two; change them together.
create or replace function public.after_a_drink(plant public.plants, at_ms bigint)
returns public.plants
language plpgsql immutable set search_path = ''
as $$
declare
  day constant bigint := 24 * 60 * 60 * 1000;
begin
  -- Growth that was saved up by an earlier drink and has come due since.
  if plant.growth_banked and at_ms >= plant.last_grew_at + day then
    plant.stage := least(plant.stage + 1, 3);
    plant.last_grew_at := plant.last_grew_at + day;
    plant.growth_banked := false;
  end if;

  plant.last_watered_at := at_ms;
  if plant.stage >= 3 then
    return plant;
  end if;

  if plant.last_grew_at is null or at_ms - plant.last_grew_at >= day then
    plant.stage := plant.stage + 1;
    plant.last_grew_at := at_ms;
    plant.growth_banked := false;
  else
    plant.growth_banked := true;
  end if;
  return plant;
end;
$$;

-- For the owner and the keeper. Gives false if the plant is no longer there.
create or replace function public.water_plant(p_id text, p_name text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  visitor constant text := (select auth.uid())::text;
  plant public.plants;
begin
  -- The lock makes a second drink at the same moment wait and start from what the first one did.
  select * into plant from public.plants where id = p_id for update;
  if not found then
    return false;
  end if;
  if plant.owner_key is distinct from visitor and not public.is_keeper() then
    raise exception 'Only the owner and the keeper can water this plant.' using errcode = 'QG003';
  end if;

  plant := public.after_a_drink(plant, public.garden_now());
  update public.plants set
    stage = plant.stage,
    last_grew_at = plant.last_grew_at,
    growth_banked = plant.growth_banked,
    last_watered_at = plant.last_watered_at,
    last_watered_by_key = visitor,
    last_watered_by_name = coalesce(nullif(left(btrim(p_name), 24), ''), 'a visitor')
  where id = p_id;
  return true;
end;
$$;

-- For the owner only. Gives false if the caller has no such plant.
create or replace function public.edit_note(p_id text, p_note text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  -- The table checks this as well, but its error message comes with the whole row, and that says
  -- who watered the plant last.
  if p_note is null or char_length(btrim(p_note)) > 80 then
    raise exception 'A note has at most 80 characters.' using errcode = '23514';
  end if;
  update public.plants set note = btrim(p_note)
    where id = p_id and owner_key = (select auth.uid())::text;
  return found;
end;
$$;

-- For the owner only. Gives false if the caller has no such plant.
create or replace function public.remove_plant(p_id text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.plants where id = p_id and owner_key = (select auth.uid())::text;
  return found;
end;
$$;

-- ---- Plants from before visitors signed in ----

-- Is anything still growing under one of these old browser keys? Lets a browser find out before
-- it asks for an account it may not need.
create or replace function public.plants_waiting(p_old_keys text[]) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select from public.plants
    where owner_key = any (p_old_keys) and owner_key ~ '^(visitor|guest)-'
  )
$$;

-- Hands the plants of an old browser key to the account that shows it. This works once: from then
-- on the old key opens nothing. Account ids are not accepted as keys, so nobody can take a plant
-- that has already been handed over.
create or replace function public.claim_plants(p_old_keys text[]) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  visitor constant text := (select auth.uid())::text;
  handed_over integer;
begin
  update public.plants set
    owner_key = visitor,
    last_watered_by_key =
      case when last_watered_by_key = any (p_old_keys) then visitor else last_watered_by_key end
  where owner_key = any (p_old_keys) and owner_key ~ '^(visitor|guest)-';
  get diagnostics handed_over = row_count;
  return handed_over;
end;
$$;

-- ---- Live updates ----

create or replace function public.beat() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  -- There is only one row, but Supabase refuses to change a table without a "where".
  update public.garden_pulse set beats = beats + 1 where id;
  return null;
end;
$$;

drop trigger if exists plants_beat on public.plants;
create trigger plants_beat after insert or update or delete on public.plants
  for each row execute function public.beat();
drop trigger if exists weather_beat on public.weather;
create trigger weather_beat after insert or update or delete on public.weather
  for each row execute function public.beat();

do $$
declare
  name text;
begin
  foreach name in array array['plants', 'weather'] loop
    if exists (
      select from pg_publication_rel
      where prrelid = format('public.%I', name)::regclass
        and prpubid = (select oid from pg_publication where pubname = 'supabase_realtime')
    ) then
      execute format('alter publication supabase_realtime drop table public.%I', name);
    end if;
  end loop;

  if not exists (
    select from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'garden_pulse'
  ) then
    alter publication supabase_realtime add table public.garden_pulse;
  end if;
end $$;

alter table public.plants replica identity default;
alter table public.weather replica identity default;

-- ---- Who may call which function ----

-- Supabase lets everyone call a new function, so that goes first.
revoke all on function
  public.is_keeper(),
  public.garden_view(),
  public.keeper_tags(),
  public.garden_now(),
  public.plant_seed(text, text, integer, text, text, text),
  public.after_a_drink(public.plants, bigint),
  public.water_plant(text, text),
  public.edit_note(text, text),
  public.remove_plant(text),
  public.plants_waiting(text[]),
  public.claim_plants(text[]),
  public.beat()
from public, anon, authenticated;

-- Looking around needs no account.
grant execute on function
  public.garden_view(),
  public.plants_waiting(text[])
to anon, authenticated;

grant execute on function
  public.is_keeper(),
  public.keeper_tags(),
  public.plant_seed(text, text, integer, text, text, text),
  public.water_plant(text, text),
  public.edit_note(text, text),
  public.remove_plant(text),
  public.claim_plants(text[])
to authenticated;

-- ---- Check ----

-- If a visitor could still get at the plants or the list of keepers some other way, stop here.
-- Everything above is then undone, and the garden is as it was.
do $$
declare
  who text;
  what text;
  may text;
begin
  foreach who in array array['anon', 'authenticated'] loop
    foreach what in array array['public.plants', 'public.keepers'] loop
      foreach may in array array['select', 'insert', 'update', 'references'] loop
        if has_any_column_privilege(who, what, may) then
          raise exception '% may still % on %. Nothing was changed.', who, may, what;
        end if;
      end loop;
      foreach may in array array['delete', 'truncate', 'trigger'] loop
        if has_table_privilege(who, what, may) then
          raise exception '% may still % on %. Nothing was changed.', who, may, what;
        end if;
      end loop;
    end loop;
  end loop;
end $$;

-- Lets the API see the functions at once.
notify pgrst, 'reload schema';

commit;

-- What you see below the editor when it worked. The first three should say "yes".
select 'Visitors cannot open the plants table' as "Check",
  case when has_any_column_privilege('anon', 'public.plants', 'select')
    or has_any_column_privilege('authenticated', 'public.plants', 'select')
    then 'NO' else 'yes' end as "Result"
union all
select 'Live updates carry no notes or names',
  case when exists (
    select from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'plants'
  ) then 'NO' else 'yes' end
union all
select 'Nothing else in the database hands out the plants',
  coalesce(
    'LOOK AT: ' || (
      select string_agg(name, ', ' order by name) from (
        select 'view ' || schemaname || '.' || viewname as name from pg_views
        where definition ~* '\mplants\M' and schemaname not in ('pg_catalog', 'information_schema')
        union all
        select 'view ' || schemaname || '.' || matviewname from pg_matviews
        where definition ~* '\mplants\M'
        union all
        select 'function ' || proname from pg_proc
        where prosecdef and prosrc ~* '\mplants\M'
          and pronamespace = 'public'::regnamespace
          and proname not in (
            'garden_view', 'keeper_tags', 'plant_seed', 'water_plant', 'edit_note',
            'remove_plant', 'plants_waiting', 'claim_plants'
          )
      ) as others
    ),
    'yes'
  )
union all
select 'Plants in the garden', count(*)::text from public.plants
union all
select 'Plants still waiting for their owner to come back', count(*)::text
  from public.plants where owner_key ~ '^(visitor|guest)-'
union all
select 'Keepers', count(*)::text from public.keepers;
