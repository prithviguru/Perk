# 🌿 Perk

**Water them before they wilt.**

Photograph a plant, and Claude works out what it is and how often it wants
watering. From then on the plant lives on a card in your grid: it stands up
tall right after you water it, and slowly droops, sags and fades as it dries
out. Watering it perks it straight back up.

## How the droop works

A plant's posture is a pure function of one thing — how long it's been since it
was last watered, relative to *its own* watering interval:

```
thirst   = (now − lastWatered) / wateringInterval     0 = just watered, 1 = due
vitality = 1 while thirst < 0.45, easing down to 0.4 as watering comes due,
           then the rest of the way to 0 by thirst 1.75
```

Nothing stores "how droopy" a plant is. Logging a watering resets the clock, so
vitality snaps back to 1 and the leaves animate upward — that's the perk-up.

Species matter. Each identified plant maps to one of six leaf shapes, and each
shape has a *stiffness* that acts as an easing exponent: a snake plant holds its
form long after a fern has flopped, but any plant left long enough past its
watering day ends up fully wilted.

`public/thirst.js` is the whole model; `public/plant.js` turns a vitality value
into an SVG.

## Look

Conservatory: a Victorian glasshouse plate — cream stock, brass hairlines,
Cormorant Garamond over Karla, and vitality drawn as an engraved rule rather
than a progress bar. Dark mode is the same room at night: deep glasshouse green
with the brass warmed up to hold contrast.

It was picked from four directions drawn against the same six plants; the
sources for all four are in `design/` (see `design/README.md`).

## Running it

```bash
git clone https://github.com/prithviguru/Perk.git
cd Perk
npm install
export ANTHROPIC_API_KEY=sk-ant-...   # needed for plant identification
npm run build
npm start                             # http://localhost:3000
```

Needs Node 20 or newer. To use it on a phone — which is the point, since you're
photographing plants — leave it running on your computer and open
`http://<your-computer-ip>:3000` from the phone on the same network
(`ipconfig getifaddr en0` on macOS prints the address). The camera button uses a
file input rather than a live camera stream, so plain HTTP over your own network
is enough; no certificate setup.

The `export` line only lasts for that terminal window. To set the key once and
forget it, append it to your shell profile instead:

```bash
echo 'export ANTHROPIC_API_KEY=sk-ant-...' >> ~/.zshrc && source ~/.zshrc
```

> Never paste the key into a file inside this repository — it is public.

To see the full droop range without waiting days for a real plant:

```bash
node scripts/seed.mjs
```

Each plant's detail view also has a **look ahead** slider that previews how it
will look days from now.

## Identification

`src/identify.ts` sends the photo to `claude-opus-5` with a structured output
schema and gets back a care profile: species, watering interval, light, drought
tolerance, a care note, and the leaf shape and foliage colour that drive how the
plant is drawn.

The Messages API's strict-schema subset has no `enum` keyword, so enum members
reach the model as a description hint rather than a hard constraint. Every closed
field carries a Zod `.catch()` default, so an unexpected value degrades that one
field instead of failing the whole identification.

The watering interval Claude suggests is only a starting point — you can edit it
per plant, which is what actually sets the droop rate.

## API

| Method | Path | |
|---|---|---|
| `GET` | `/api/plants` | List every plant |
| `GET` | `/api/plants/:id` | One plant with its watering log |
| `POST` | `/api/plants` | Multipart `photo` (+ optional `nickname`) → identify and add |
| `POST` | `/api/plants/:id/water` | Log a watering — this is the perk-up |
| `POST` | `/api/plants/:id/undo-water` | Undo an accidental watering |
| `PATCH` | `/api/plants/:id` | Edit `nickname` / `wateringIntervalDays` |
| `DELETE` | `/api/plants/:id` | Remove a plant and its photo |

## Storage

Plants live in `data/plants.json` and photos in `data/photos/`, both gitignored.
Writes are serialised and land atomically via rename. It's a single-user local
app; swapping the store for a database means reimplementing `src/store.ts` only.

## About this repository

This repository began life as **Showtime**, a TV and movie tracker. That app is
deprecated and none of it remains — the repository was repurposed and renamed,
and Perk is now the only thing here. Commits before the initial Perk commit are
the leftover history of the old project.
