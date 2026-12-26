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
- **Messages.** The note on a tag is a message for Jepoy. Other visitors do not see it, and their
  browsers never receive it. Jepoy signs in from the menu and can read every note.
- **Names.** The same goes for the names on tags. You still see your own name. Jepoy sees every name
  after signing in.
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

The menu in the top right corner shows the name this browser is visiting as. In a shared garden it
is also where the keeper signs in to read every note.

Without Supabase keys, the garden is saved in this browser's `localStorage`, and other tabs in the
same browser keep up with it. Add the keys (see [Moving to Supabase](#moving-to-supabase)) and every
visitor shares one garden, with live updates when someone plants, waters, or removes a plant.

If the browser refuses to save, a garden without keys lives in memory until the page closes, and is
saved after all as soon as the browser lets it. In a shared garden the plants and notes stay, but the
browser forgets which are yours. The garden tells you so when you plant something or change a note.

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

## Older phones

Many phones no longer get new browsers: the iPhone 6s, the 7 and the first SE stay on iOS 15, Android
6 stays on Chrome 106. The garden works in Safari 15.4, Chrome 99 and Firefox 97 and anything newer.
The list is `build.target` in `vite.config.ts`. An older browser, such as the one on an iPhone 6, gets
a sentence that says so. The same sentence, less sure of itself, comes up when the page is stuck for
ten seconds. Both are in `index.html`.

A browser drops every line of a style sheet it cannot read, without a word. That once left the whole
garden empty on such phones, with only the buttons on it. So nothing that gives something its size or
its place may need a newer browser. `src/lib/everyDevice.test.ts` stops the ones that did.

Some Android browsers darken every website when the phone is in dark mode. They turn light colours
black, so nothing light and solid may lie over the garden. The page asks them not to (`color-scheme:
only light`), but not all of them listen.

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
    supabase.ts      the Supabase clients, or nothing when the env keys are missing
    account.ts       gives this browser an account when it first plants something
    carefulFetch.ts  keeps that account from getting lost when Supabase is busy
    keeper.ts        the keeper's sign-in, and the tags only they can read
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
  schema.sql         the shared garden: tables, and who may see and do what
```

## Moving to Supabase

The garden talks to storage through `GardenStorage` in `src/lib/storage.ts`. When the two env keys
below are set, that interface uses a shared garden in Supabase. Without the keys the app keeps using
`localStorage` and still runs offline.

### 1. Let visitors have an account without noticing

In the Supabase dashboard, open **Authentication → Sign In / Providers** and switch on **Allow
anonymous sign-ins**. Leave **Allow new users to sign up** on as well. A visitor gets such an account
when they first plant something, and never sees or types anything. People who only look around get
none. Supabase allows 30 of these per hour from one network; for a garden party on one Wi-Fi, raise
that under **Authentication → Rate Limits**.

### 2. Paste the schema

Open the **SQL Editor**, paste the whole of `supabase/schema.sql`, and run it. The first three lines
of the answer should say "yes". The file can be run again after a change. It either finishes or
leaves everything as it was, and it never removes a plant or changes a note.

Columns are the snake_case versions of the fields in `types.ts` (`zoneId` is `zone_id`). The unique
index on `(zone_id, slot_index)` is what makes sure two people cannot claim the same place.

### 3. Become the keeper

1. Under **Authentication → Users**, choose **Add user → Create new user**. Use your email and a new,
   long password, and let it confirm the account right away. If Supabase says the address is already
   taken and you did not do that yourself, stop: somebody else may have signed up with it.
2. In the SQL Editor, run this with your own address. One row should come back.

```sql
insert into public.keepers (user_id)
select id from auth.users
where email = 'you@example.com' and email_confirmed_at is not null
on conflict do nothing
returning user_id;
```

You can now sign in from the garden's menu. To take the role away again, delete the row from
`keepers`.

### 4. Add the `.env` keys

Copy `.env.example` to `.env` and fill in the project URL and publishable key from **Project
Settings → API Keys**. A legacy anon public key also works. Never use a secret key here: it gets past
every rule below, and everything in the page is public.

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
```

Restart `npm run dev` after saving. Vite only reads these at startup.

To see that everything works, open the garden in a private window, plant a seed and remove it again.
Then sign in as the keeper from the menu.

### If the garden is already live

Switch on anonymous sign-ins and create the keeper's user first. Visitors do not notice either. Then
do the rest right after each other: run the schema, add yourself to `keepers`, and push to `main`.
Once the schema has run, the old page cannot open the garden any more, so it stays closed until the
new page is out. Nothing is lost in between. Whoever still has the old page open has to reload it.

### What keeps the notes private

- **The tables are shut.** The publishable key is in the page for anyone to find, so the database does
  not trust it with anything. The page can only call the functions in `supabase/schema.sql`, and each
  of those looks at who is asking. `garden_view` gives everyone the plants, and names and notes only
  with the caller's own. `keeper_tags` gives all of them, and only to accounts listed in `keepers`.
- **Live updates say that something changed, not what.** Browsers listen to `garden_pulse`, which
  holds nothing but a counter, and then look at the garden again.
- **Watering is worked out by the database**, by its own clock and one drink at a time. The rules are
  in `after_a_drink` and must match `waterPlant` in `gardenRules.ts`; a test compares them.
- **The two-plant limit** is checked there too. It counts per account, so somebody who clears their
  browser can start again.

`npm test` runs the app's storage code against the real schema in a small Postgres inside the test
(`src/lib/sharedGarden.test.ts`), including a stranger who tries to read and change things.

### Good to know

- **Do not clean up anonymous users.** Supabase's guide suggests deleting those older than 30 days.
  Here they own the plants: the plants would stay, but nobody could water them except the keeper.
  For the same reason, leave the time limits under **Authentication → Sessions** off.
- **An account lives in one browser**, just as the garden's memory of a visitor always has. Clearing
  the browser's data means losing touch with the plants. The keeper can still water them. In a
  browser that has no room left to save an account, the garden does not plant anything and says why.
- **Plants from before there were accounts** still have the key their browser once made up. The first
  browser that comes back with that key gets them, and the key is worth nothing from then on. Before
  this change those keys, and the notes, could be read by anyone who knew where to look.

Docs:
[Anonymous sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous),
[Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes),
[row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security),
[database functions](https://supabase.com/docs/guides/database/functions).
