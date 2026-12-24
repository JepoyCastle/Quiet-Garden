-- The Quiet Garden on Supabase: tables, checks, access and realtime.
--
-- Paste it into the SQL editor of a project, or run it as a migration. It can be run again at any
-- time, and it also upgrades tables made before the garden had zones: old rows keep their place
-- on the Sunny Lawn, just as the app does for gardens saved in the browser.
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

-- ---- Access ----

-- New tables are not reachable from the browser without explicit grants.
-- Visitors never sign in: the anon key is enough, and owner_key stays in the browser.
grant select, insert, update, delete on public.plants to anon, authenticated;
grant select, insert, update on public.weather to anon, authenticated;

alter table public.plants enable row level security;
alter table public.weather enable row level security;

-- FOR TRYING IT OUT ONLY: anyone with the anon key can change or remove anything.
-- See "Before you share it" in the README for what to put here instead.
drop policy if exists "try-out" on public.plants;
create policy "try-out" on public.plants for all to anon, authenticated using (true) with check (true);
drop policy if exists "try-out" on public.weather;
create policy "try-out" on public.weather for all to anon, authenticated using (true) with check (true);

-- Realtime needs the previous row on updates and deletes that are not keyed only by id.
alter table public.plants replica identity full;
alter table public.weather replica identity full;

-- ---- Realtime ----

do $$
declare
  name text;
begin
  foreach name in array array['plants', 'weather'] loop
    if not exists (
      select from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = name
    ) then
      execute format('alter publication supabase_realtime add table public.%I', name);
    end if;
  end loop;
end $$;

commit;
