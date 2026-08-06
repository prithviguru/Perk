import type { MediaType } from './types';

export function year(releaseDate: string | null): string | null {
  if (!releaseDate) return null;
  const parsed = releaseDate.slice(0, 4);
  return /^\d{4}$/.test(parsed) ? parsed : null;
}

export function mediaLabel(mediaType: MediaType): string {
  return mediaType === 'movie' ? 'Movie' : 'TV';
}

export function runtimeLabel(minutes: number | null, mediaType: MediaType): string | null {
  if (!minutes || minutes <= 0) return null;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const duration = hours > 0 ? (rest > 0 ? `${hours}h ${rest}m` : `${hours}h`) : `${rest}m`;
  return mediaType === 'tv' ? `${duration} / ep` : duration;
}

/** "Watched 3 days ago" style relative dates, falling back to a plain date. */
export function relativeDate(isoDate: string | null): string | null {
  if (!isoDate) return null;
  const then = new Date(isoDate);
  if (Number.isNaN(then.getTime())) return null;

  const days = Math.floor((Date.now() - then.getTime()) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) {
    const weeks = Math.floor(days / 7);
    return weeks === 1 ? 'a week ago' : `${weeks} weeks ago`;
  }
  if (days < 365) {
    const months = Math.floor(days / 30);
    return months === 1 ? 'a month ago' : `${months} months ago`;
  }
  return then.toLocaleDateString(undefined, { year: 'numeric', month: 'short' });
}

/** Joins non-empty parts with a middot, e.g. "Movie · 2024 · 2h 10m". */
export function metaLine(...parts: (string | null | undefined)[]): string {
  return parts.filter(Boolean).join('  ·  ');
}
