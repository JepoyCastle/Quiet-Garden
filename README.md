# The Quiet Garden

A small shared garden for friends and family. Claim a spot, plant a seed, water what you planted,
and leave a message for Jepoy on a wooden tag. Nothing here ever dies. A plant that has been left
alone for a while dozes off, and wakes up the moment it is watered.

## Running it

You need Node 22.12 or newer in the 22 line, or Node 24.

```sh
npm install
npm run dev      # http://localhost:5173, reloads as you edit
npm run build    # type-checks, then writes the site to dist/
npm test         # rules, storage and visitor tests
```

`npm run preview` serves the built site. The fonts are bundled, so nothing is fetched from other
sites while the garden is open.

Pushes to `main` also publish the site with GitHub Pages (see `.github/workflows/pages.yml`). Add
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as repository secrets so the live garden uses
Supabase. Without those secrets the published site falls back to each visitor's own browser.

## A look around

- **Walk around.** The garden has five zones: the Sunny Lawn, the Lotus Pond, the Orchid Pergola,
  the Kitchen Rack and the Small Orchard. The signposts show how many plants grow in each. The zone
  is part of the address (`#pond`), so a reload brings you back to the same zone, and the browser's
  Back button to the one before.
- **Come in.** The first visit asks for your name. This browser remembers it, including for as long
  as a private window stays open. A new private window starts fresh.
- **Plant.** Choose an empty place, pick one of 16 plants, and leave an optional message for Jepoy
  (up to 80 characters). Each browser can keep two plants. If you already have one and try another
  place, the garden asks whether to plant another or remove an existing plant. Plants that feel at
  home in the zone come first, but anything can grow anywhere.
- **Water.** Open a plant you planted and give it a drink. The tag remembers who watered it last.
- **Messages.** The note on a tag is a message for Jepoy. Other visitors do not see it. Jepoy can
  unlock the keeper view from the menu with the keeper password and read every note.
- **Names.** Other visitors do not see the names on tags. You still see your own name. Jepoy sees
  every name after unlocking the keeper view.
- **Remove.** You can take your own plant out of the garden.
- **Jump to my plant.** Takes you to your own plant, wherever it is. If you have several, press it
  again for the next one.
- **Touch things.** Tap the pond, a flower, a butterfly.

There is always room for one more. Once four in five places in a zone are taken, new ones open up
further down. Nobody's plant is ever moved, replaced or removed to make space.

A new garden starts empty. The first visit opens with a short welcome: what the garden is for, the
metaphor behind the plants, and a few steps for planting, watering and leaving a note. Skip it if
you already know the way.

The small button next to the menu turns on **garden sounds**: a drop when you water something or tap
the pond, a wooden chime when you plant or walk to another zone. Sound is off until you turn it on.
The choice is remembered, but after a reload the browser itself keeps the page silent until your
first click or key press.

The menu can also turn on **music**: a quiet looping mood. Choose Morning dew, Pond hush, or Evening
lanterns, or turn the music off and keep the other garden sounds.

The garden light follows the visitor's own timezone clock: morning from 5, afternoon from 12,
golden hour from 17 and night from 20. After dark the butterflies rest and the fireflies come out.
Rain, light previews, pretend visitors and day simulation are not on the visitor menu.

The menu in the top right corner shows the name this browser is visiting as, and a keeper unlock
for reading every note.

Without Supabase keys, the garden is saved in this browser's `localStorage`, and other tabs in the
same browser keep up with it. Add the keys (see [Moving to Supabase](#moving-to-supabase)) and every
visitor shares one garden, with live updates when someone plants, waters, or removes a plant. If
the browser refuses to save, what you do lives in memory until the page closes. The garden tells you
so when you plant something or change a note, and saves it after all as soon as the browser lets it.

## How things grow and rest

| Plant          | Looks freshly watered for | Dozes off after | Feels at home in  |
| -------------- | ------------------------- | --------------- | ----------------- |
| Sunflower      | 2 days                    | 6 dry days      | lawn              |
| Daisy          | 2 days                    | 7 dry days      | lawn, orchard     |
| Wildflower     | 2 days                    | 5 dry days      | lawn, orchard     |
| Fern           | 1 day                     | 14 dry days     | lawn, pergola     |
| Succulent      | 1 day                     | 14 dry days     | lawn              |
| Mushroom       | 1 day, small in between   | 7 dry days      | lawn, orchard     |
| Orchid         | 2 days                    | 14 dry days     | pergola           |
| Water lily     | 2 days                    | 10 dry days     | pond              |
| Tomato         | 1 day                     | 5 dry days      | kitchen           |
| Eggplant       | 1 day                     | 6 dry days      | kitchen           |
| Chili          | 1 day                     | 7 dry days      | kitchen           |
| Kangkong       | 1 day                     | 5 dry days      | kitchen, pond     |
| Calamansi      | 1 day                     | 10 dry days     | orchard           |
| Strawberry     | 1 day                     | 6 dry days      | orchard, kitchen  |
| Mango tree     | 1 day                     | 14 dry days     | orchard           |
| Cherry blossom | 2 days                    | 14 dry days     | orchard           |

- There are four stages: seed, sprout, growing, and full bloom or ready to harvest.
- The first drink sprouts a seed at once. After that a plant moves up at most one stage in any 24
  hours, no matter how many people water it. Rain counts as a drink like any other.
- A drink during those 24 hours is saved, one at most, and the next stage then arrives by itself.
- Dozing off changes how a plant looks, never its stage. Seeds count their dry days from planting.
- While it rains, every plant looks fresh.
- Damp soil after the rain, or a seed planted while it is raining, counts as watered but not as a
  drink that makes a plant grow.

The table is `PLANT_CATALOG` in `src/lib/plantCatalog.ts`; the 24 hours are `GROWTH_COOLDOWN_MS` in
`src/lib/gardenRules.ts`.

## Zones and slots

A plant is saved with the zone it grows in (`zoneId`) and the number of its place there
(`slotIndex`, counting from 0). Where that place is on the screen follows from the number alone, so
a plant stands in the same spot on every visit. Slots 0 to 17 on the lawn and 0 to 11 in the other
zones belong to the painted scene; after that the ground continues in strips of six.

Gardens saved before there were zones have a `spotId` such as `spot-07` instead. The first time such
a garden is opened, its plants keep their places on the lawn (`spot-07` becomes slot 6) and are saved
in the new form under `quiet-garden:zone-plants`. The old list, `quiet-garden:plants`, is left as it
was. That happens once, so reload any tab that was still open with the older version: what is
planted or watered there from then on only reaches the old list.

If two plants claim the same slot, or a slot cannot be read, the plant gets the next free one. Rows
this version does not understand are not shown, but they stay in storage.

To add a kind of plant: add its name to `PLANT_TYPES` in `types.ts`, an entry to the catalog, a
drawing to `components/plants/` with its heights in `stature.ts`, and a container to
`components/plants/containers/index.ts`. The type checker points out whatever is missing. With
Supabase, also add it to the check in `supabase/schema.sql` and run that file again.

## Where things are

```
src/
  App.tsx            puts the pieces together: which zone, which place is open
  index.css          colours, fonts and base styles
  hooks/
    useGarden.ts     everything the page can do: plant, water, rain, switch visitor
    useZone.ts       the zone being visited, kept in the address
    useSound.ts      sound and music on or off, and the first click that browsers wait for
  lib/
    types.ts         the shape of a plant, the weather and a visitor
    plantCatalog.ts  the 16 plants: names, groups, thirst, home zones
    gardenRules.ts   growing, resting and wording, as pure functions of (plant, now)
    zones.ts         the names of the zones
    slots.ts         how many places a zone shows, and when it grows
    layouts/         where the places are in each zone, for wide and tall windows
    storage.ts       the GardenStorage interface, localStorage, and the Supabase backend
    supabase.ts      the Supabase client, or nothing when the env keys are missing
    savedRows.ts     reads saved plants, old or new, and finds everyone a place
    device.ts        who this browser belongs to, guests, the simulated clock
    localStore.ts    JSON in localStorage, and tabs that wait for each other when they save
    soundEngine.ts   rain, water drops, chimes and mood music, made with the Web Audio API
    moodMusic.ts     the three looping moods
    timeOfDay.ts     which light belongs to which hour
    welcome.ts       whether this browser has seen the splash and the tutorial
    *.test.ts        tests for all of the above that has rules in it
  components/        one file for each main piece of the page, and their parts in:
    zones/           the five painted scenes, and the strips they grow by
    ground/          shapes and colours for painting; the lawn's wall, beds, pond and path
    plants/          the drawn plants, their containers and the water splash
    wildlife/        koi, butterflies, fireflies, petals, bubbles
    plot/            scrolling: what is near the window, and keeping a place in view
    panel/           the panel for planting a seed or reading a tag
    controls/        the corner menu, the sound button, music, and the signposts
supabase/
  schema.sql         tables for a shared garden
```

## Moving to Supabase

The garden talks to storage through `GardenStorage` in `src/lib/storage.ts`. When the two env keys
below are set, that interface reads and writes the `plants` and `weather` tables. `ownerKey` stays
in this browser's `localStorage`, so visitors never create an account or sign in. Without the keys
the app keeps using `localStorage` and still runs offline.

### 1. Paste the schema

In the Supabase dashboard, open the **SQL Editor**, paste the whole of `supabase/schema.sql`, and
run it. It creates `plants` and `weather`, grants the anon key access, and can be run again after a
change. Columns are the snake_case versions of the fields in `types.ts` (`zoneId` is `zone_id`,
`lastWateredByName` is `last_watered_by_name`). The unique index on `(zone_id, slot_index)` is what
makes sure two people cannot claim the same place.

### 2. Add the `.env` keys

Copy `.env.example` to `.env` and fill in the project URL and publishable key from **Project
Settings → API Keys**. A legacy anon public key also works. Never use a secret key here.

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
```

Restart `npm run dev` after saving. Vite only reads these at startup.

### 3. Turn on Realtime for `plants`

The schema already adds `plants` (and `weather`) to the `supabase_realtime` publication. Confirm it
in **Database → Publications → supabase_realtime**: `plants` should be listed. If it is not, run:

```sql
alter publication supabase_realtime add table public.plants;
```

With that in place, a friend planting a seed, changing a note, watering, or the host turning on
Rain shows up for everyone currently looking at the garden, without a refresh.

An empty `plants` table stays empty until someone plants a seed. After that the garden is shared.

### Before you share it

- **`ownerKey` is a courtesy label, not security.** It is a random string the browser makes up,
  and "only edit your own note" is checked in the browser. The try-out policies let anyone with
  the anon key change any row. Real use needs Supabase Auth, with the signed-in user's id as the
  `ownerKey` and row-level security that enforces it.
- **Watering needs a database function.** Neighbours have to be able to water plants they do not
  own, so an "owners can update their own rows" policy blocks them. The hook also reads a plant,
  works out what a drink does and writes those fields back. A note and a drink do not get in each
  other's way, but of two drinks at the same moment the later write wins, which can lose one of them
  or even a stage. A function such as `water_plant(plant_id)` that locks the row and applies the
  rules using the server's clock solves both. The same goes for rain, which waters every plant.
- **Hide "Simulate +1 day".** That clock belongs to one browser. With a shared backend it would write
  future timestamps for everyone, which holds back growth and postpones dozing off until the real
  date catches up.
- **Hide "Visiting as" and "Start the garden over" too.** The first lets anyone act as anyone, the
  second clears the garden for everybody.
- **Decide who controls the rain.** The app has no host role; whoever opens the menu can switch it.

Docs:
[Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes),
[row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security),
[database functions](https://supabase.com/docs/guides/database/functions),
[explicit grants for new tables](https://github.com/orgs/supabase/discussions/45329).
