import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';

import { titleKey, type LibraryItem, type LibraryStatus, type MediaType, type Title, type TitleDetails } from '../types';

type ItemRow = {
  id: number;
  tmdb_id: number;
  media_type: MediaType;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string | null;
  overview: string | null;
  vote_average: number | null;
  genres: string;
  runtime: number | null;
  status: LibraryStatus;
  added_at: string;
  watched_at: string | null;
};

function parseGenres(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((g): g is string => typeof g === 'string') : [];
  } catch {
    return [];
  }
}

function toItem(row: ItemRow): LibraryItem {
  return {
    id: row.id,
    tmdbId: row.tmdb_id,
    mediaType: row.media_type,
    title: row.title,
    posterPath: row.poster_path,
    backdropPath: row.backdrop_path,
    releaseDate: row.release_date,
    overview: row.overview,
    voteAverage: row.vote_average,
    genres: parseGenres(row.genres),
    runtime: row.runtime,
    status: row.status,
    addedAt: row.added_at,
    watchedAt: row.watched_at,
  };
}

const UPSERT_SQL = `
  INSERT INTO items (
    tmdb_id, media_type, title, poster_path, backdrop_path, release_date,
    overview, vote_average, genres, runtime, status, added_at, watched_at
  )
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT (media_type, tmdb_id) DO UPDATE SET
    title         = excluded.title,
    poster_path   = excluded.poster_path,
    backdrop_path = excluded.backdrop_path,
    release_date  = excluded.release_date,
    overview      = excluded.overview,
    vote_average  = excluded.vote_average,
    -- Search results carry no genres or runtime, so an incoming empty value
    -- must not wipe richer data already saved from the details endpoint.
    genres        = CASE WHEN excluded.genres = '[]' THEN items.genres ELSE excluded.genres END,
    runtime       = COALESCE(excluded.runtime, items.runtime),
    status        = excluded.status,
    watched_at    = excluded.watched_at
`;

async function upsert(
  db: SQLiteDatabase,
  title: Title | TitleDetails,
  status: LibraryStatus,
  watchedAt: string | null,
): Promise<void> {
  const genres = 'genres' in title ? title.genres : [];
  const runtime = 'runtime' in title ? title.runtime : null;

  await db.runAsync(UPSERT_SQL, [
    title.tmdbId,
    title.mediaType,
    title.title,
    title.posterPath,
    title.backdropPath,
    title.releaseDate,
    title.overview,
    title.voteAverage,
    JSON.stringify(genres),
    runtime,
    status,
    new Date().toISOString(),
    watchedAt,
  ]);
}

type LibraryContextValue = {
  items: LibraryItem[];
  watchlist: LibraryItem[];
  watched: LibraryItem[];
  isLoading: boolean;
  getItem: (mediaType: MediaType, tmdbId: number) => LibraryItem | undefined;
  addToWatchlist: (title: Title | TitleDetails) => Promise<void>;
  markWatched: (title: Title | TitleDetails) => Promise<void>;
  moveToWatchlist: (title: Title | TitleDetails) => Promise<void>;
  remove: (mediaType: MediaType, tmdbId: number) => Promise<void>;
};

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    const rows = await db.getAllAsync<ItemRow>('SELECT * FROM items ORDER BY added_at DESC');
    if (isMounted.current) {
      setItems(rows.map(toItem));
    }
  }, [db]);

  useEffect(() => {
    refresh().finally(() => {
      if (isMounted.current) setIsLoading(false);
    });
  }, [refresh]);

  const addToWatchlist = useCallback(
    async (title: Title | TitleDetails) => {
      await upsert(db, title, 'watchlist', null);
      await refresh();
    },
    [db, refresh],
  );

  const markWatched = useCallback(
    async (title: Title | TitleDetails) => {
      await upsert(db, title, 'watched', new Date().toISOString());
      await refresh();
    },
    [db, refresh],
  );

  const moveToWatchlist = useCallback(
    async (title: Title | TitleDetails) => {
      await upsert(db, title, 'watchlist', null);
      await refresh();
    },
    [db, refresh],
  );

  const remove = useCallback(
    async (mediaType: MediaType, tmdbId: number) => {
      await db.runAsync('DELETE FROM items WHERE media_type = ? AND tmdb_id = ?', [mediaType, tmdbId]);
      await refresh();
    },
    [db, refresh],
  );

  const byKey = useMemo(() => {
    const map = new Map<string, LibraryItem>();
    for (const item of items) {
      map.set(titleKey(item.mediaType, item.tmdbId), item);
    }
    return map;
  }, [items]);

  const getItem = useCallback(
    (mediaType: MediaType, tmdbId: number) => byKey.get(titleKey(mediaType, tmdbId)),
    [byKey],
  );

  const value = useMemo<LibraryContextValue>(
    () => ({
      items,
      watchlist: items.filter((item) => item.status === 'watchlist'),
      // Most recently watched first, rather than most recently added.
      watched: items
        .filter((item) => item.status === 'watched')
        .sort((a, b) => (b.watchedAt ?? '').localeCompare(a.watchedAt ?? '')),
      isLoading,
      getItem,
      addToWatchlist,
      markWatched,
      moveToWatchlist,
      remove,
    }),
    [items, isLoading, getItem, addToWatchlist, markWatched, moveToWatchlist, remove],
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary(): LibraryContextValue {
  const context = useContext(LibraryContext);
  if (!context) {
    throw new Error('useLibrary must be used inside a LibraryProvider');
  }
  return context;
}
