import type { MediaType, Title, TitleDetails } from '../types';

const BASE_URL = 'https://api.themoviedb.org/3';
const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

/**
 * TMDB offers two auth schemes. The v4 read access token (a long JWT) is
 * preferred; the older v3 key is accepted as a fallback so either value from
 * the TMDB settings page works.
 */
const ACCESS_TOKEN = process.env.EXPO_PUBLIC_TMDB_ACCESS_TOKEN?.trim();
const API_KEY = process.env.EXPO_PUBLIC_TMDB_API_KEY?.trim();

export const hasTmdbCredentials = Boolean(ACCESS_TOKEN || API_KEY);

export class TmdbError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = 'TmdbError';
  }
}

async function request<T>(
  path: string,
  params: Record<string, string | number | boolean> = {},
  signal?: AbortSignal,
): Promise<T> {
  if (!hasTmdbCredentials) {
    throw new TmdbError('No TMDB credentials configured.');
  }

  const url = new URL(BASE_URL + path);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }

  const headers: Record<string, string> = { accept: 'application/json' };
  if (ACCESS_TOKEN) {
    headers.Authorization = `Bearer ${ACCESS_TOKEN}`;
  } else if (API_KEY) {
    url.searchParams.set('api_key', API_KEY);
  }

  let response: Response;
  try {
    response = await fetch(url.toString(), { headers, signal });
  } catch (error) {
    // Let cancellations propagate untouched so callers can ignore them.
    if (error instanceof Error && error.name === 'AbortError') throw error;
    throw new TmdbError('Could not reach TMDB. Check your connection.');
  }

  if (response.status === 401) {
    throw new TmdbError('TMDB rejected the API credentials.', 401);
  }
  if (response.status === 429) {
    throw new TmdbError('Rate limited by TMDB. Try again in a moment.', 429);
  }
  if (!response.ok) {
    throw new TmdbError(`TMDB request failed (${response.status}).`, response.status);
  }

  return (await response.json()) as T;
}

type TmdbSearchResult = {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  overview?: string;
  vote_average?: number;
};

function isSupportedMediaType(value: string | undefined): value is MediaType {
  return value === 'movie' || value === 'tv';
}

/** TMDB returns `""` rather than null for missing dates; normalise to null. */
function emptyToNull(value: string | undefined | null): string | null {
  return value ? value : null;
}

function normalise(raw: TmdbSearchResult, mediaType: MediaType): Title {
  return {
    tmdbId: raw.id,
    mediaType,
    title: (mediaType === 'movie' ? raw.title : raw.name) ?? 'Untitled',
    posterPath: raw.poster_path ?? null,
    backdropPath: raw.backdrop_path ?? null,
    releaseDate: emptyToNull(mediaType === 'movie' ? raw.release_date : raw.first_air_date),
    overview: emptyToNull(raw.overview),
    // TMDB uses 0 to mean "not rated yet" rather than an actual zero score.
    voteAverage: raw.vote_average ? raw.vote_average : null,
  };
}

/** Search movies and TV in one call, dropping people and other media types. */
export async function searchTitles(query: string, signal?: AbortSignal): Promise<Title[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const data = await request<{ results: TmdbSearchResult[] }>(
    '/search/multi',
    { query: trimmed, include_adult: false, language: 'en-US', page: 1 },
    signal,
  );

  return data.results
    .filter((raw) => isSupportedMediaType(raw.media_type))
    .map((raw) => normalise(raw, raw.media_type as MediaType));
}

/** Popular titles this week — used to fill the search screen before typing. */
export async function fetchTrending(signal?: AbortSignal): Promise<Title[]> {
  const data = await request<{ results: TmdbSearchResult[] }>(
    '/trending/all/week',
    { language: 'en-US' },
    signal,
  );

  return data.results
    .filter((raw) => isSupportedMediaType(raw.media_type))
    .map((raw) => normalise(raw, raw.media_type as MediaType));
}

type TmdbDetails = TmdbSearchResult & {
  genres?: { id: number; name: string }[];
  runtime?: number | null;
  episode_run_time?: number[];
  number_of_seasons?: number;
  number_of_episodes?: number;
  status?: string;
};

export async function fetchTitleDetails(
  mediaType: MediaType,
  tmdbId: number,
  signal?: AbortSignal,
): Promise<TitleDetails> {
  const raw = await request<TmdbDetails>(`/${mediaType}/${tmdbId}`, { language: 'en-US' }, signal);

  return {
    ...normalise(raw, mediaType),
    genres: raw.genres?.map((genre) => genre.name) ?? [],
    runtime: mediaType === 'movie' ? (raw.runtime ?? null) : (raw.episode_run_time?.[0] ?? null),
    seasonCount: raw.number_of_seasons ?? null,
    episodeCount: raw.number_of_episodes ?? null,
    status: raw.status ?? null,
  };
}

export function posterUrl(path: string | null, size: 'w185' | 'w342' | 'w500' = 'w342'): string | null {
  return path ? `${IMAGE_BASE_URL}/${size}${path}` : null;
}

export function backdropUrl(path: string | null, size: 'w780' | 'w1280' = 'w780'): string | null {
  return path ? `${IMAGE_BASE_URL}/${size}${path}` : null;
}
