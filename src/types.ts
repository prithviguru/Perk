export type MediaType = 'movie' | 'tv';

export type LibraryStatus = 'watchlist' | 'watched';

/** A title as returned by TMDB search/details, normalised across movie and tv. */
export type Title = {
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  /** ISO date (`YYYY-MM-DD`) of release / first air. May be an empty string on TMDB. */
  releaseDate: string | null;
  overview: string | null;
  voteAverage: number | null;
};

/** Extra fields only present once we fetch the full details endpoint. */
export type TitleDetails = Title & {
  genres: string[];
  /** Movies: feature length. TV: typical episode length. Minutes. */
  runtime: number | null;
  /** TV only. */
  seasonCount: number | null;
  episodeCount: number | null;
  status: string | null;
};

/** A row in the local library. */
export type LibraryItem = Title & {
  id: number;
  status: LibraryStatus;
  genres: string[];
  runtime: number | null;
  addedAt: string;
  watchedAt: string | null;
};

export function titleKey(mediaType: MediaType, tmdbId: number): string {
  return `${mediaType}:${tmdbId}`;
}
