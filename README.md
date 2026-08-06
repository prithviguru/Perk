# Showtime

A TV and movie tracker for iOS and Android — what you've watched, and what you
mean to watch next. Built as a replacement for TV Time.

Everything lives on your phone in a local SQLite database. There is no server,
no account, and nothing syncs anywhere.

## What it does today

- **Search** movies and TV via [TMDB](https://www.themoviedb.org), the same
  catalogue TV Time used.
- **Watchlist** — the to-watch queue, filterable by movies / TV.
- **Watched** — your history, newest first.
- **Title details** — poster, backdrop, genres, runtime, season count, synopsis,
  and the TMDB score.

Marking something watched moves it out of the watchlist and stamps the date;
you can move it back or delete it entirely from the detail screen.

## Setup

You need a free TMDB API key. It's the metadata source for every title.

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Get a TMDB token**

   Create an account at [themoviedb.org](https://www.themoviedb.org/signup),
   then go to **Settings → API** and request a key (personal use is approved
   instantly and is free). Copy the **API Read Access Token** — the long one
   starting with `ey`.

3. **Add it to `.env`**

   ```bash
   cp .env.example .env
   ```

   Paste the token after `EXPO_PUBLIC_TMDB_ACCESS_TOKEN=`. The older
   32-character API key works too, as `EXPO_PUBLIC_TMDB_API_KEY`.

4. **Run it**

   ```bash
   npm start
   ```

   Scan the QR code with [Expo Go](https://expo.dev/go) on your phone, or press
   `i` / `a` for a simulator. Restart the server after changing `.env` — Expo
   inlines those values when it builds the bundle.

Until a token is present, the Search tab shows a setup prompt instead of results.

### A note on the API key

Anything prefixed `EXPO_PUBLIC_` is compiled into the app bundle, so the token
ships inside the binary rather than staying secret. For a personal, side-loaded
app that's the normal tradeoff, and a TMDB read token is read-only and free to
rotate. If you ever distribute this on an app store, proxy TMDB through a small
backend and keep the token there instead.

## Project layout

```
app/                      screens (expo-router — file path is the route)
  _layout.tsx             database + library providers, stack config
  (tabs)/                 watchlist, watched, search
  title/[mediaType]/[tmdbId].tsx
src/
  api/tmdb.ts             TMDB client (search, trending, details, image URLs)
  db/schema.ts            table definitions + versioned migrations
  db/library.tsx          library state and mutations, backed by SQLite
  components/             Poster, TitleRow, Button, FilterChips, ...
  format.ts               date / runtime / metadata formatting
```

### How data is stored

One `items` table holds both movies and TV, keyed by
`(media_type, tmdb_id)`. `status` is either `watchlist` or `watched`, so moving
a title between lists is a status update rather than a row move.

Writes go through a single upsert that deliberately preserves richer fields:
search results carry no genres or runtime, so re-saving a title from search
won't overwrite details already fetched from the details endpoint.

Schema changes go in the `MIGRATIONS` array in `src/db/schema.ts` — append a new
function, never edit one that has shipped. SQLite's `user_version` tracks which
have run.

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Start the Expo dev server |
| `npm run ios` / `npm run android` | Launch on a simulator/emulator |
| `npm run typecheck` | TypeScript, no emit |

## Not built yet

Deliberately out of scope for this first version, in rough priority order:

- **Episode-level TV tracking** — mark individual episodes, next-up per show,
  progress bars. This was TV Time's core loop and is the biggest gap.
- **Ratings and notes** per title.
- **Stats** — hours watched, genre breakdown.
- **Upcoming episode calendar** for shows you follow.
- **Backup / export** — right now the database lives only on the device, so a
  lost phone means a lost library.
