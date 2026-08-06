import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { backdropUrl, fetchTitleDetails, hasTmdbCredentials, TmdbError } from '../../../src/api/tmdb';
import { Button } from '../../../src/components/Button';
import { Poster } from '../../../src/components/Poster';
import { useLibrary } from '../../../src/db/library';
import { mediaLabel, metaLine, relativeDate, runtimeLabel, year } from '../../../src/format';
import { colors, radius, spacing } from '../../../src/theme';
import type { MediaType, Title, TitleDetails } from '../../../src/types';

function isMediaType(value: string | undefined): value is MediaType {
  return value === 'movie' || value === 'tv';
}

export default function TitleDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ mediaType: string; tmdbId: string }>();
  const { getItem, addToWatchlist, markWatched, moveToWatchlist, remove } = useLibrary();

  const mediaType = isMediaType(params.mediaType) ? params.mediaType : null;
  const tmdbId = Number(params.tmdbId);
  const isValidRoute = mediaType !== null && Number.isFinite(tmdbId);

  const saved = isValidRoute ? getItem(mediaType, tmdbId) : undefined;

  const [details, setDetails] = useState<TitleDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isValidRoute || !hasTmdbCredentials) {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    fetchTitleDetails(mediaType, tmdbId, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setDetails(result);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setError(cause instanceof TmdbError ? cause.message : 'Could not load this title.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [isValidRoute, mediaType, tmdbId]);

  /**
   * Prefer freshly fetched details, but fall back to the saved copy so the
   * screen still works offline for anything already in the library.
   */
  const title: Title | TitleDetails | null = details ?? saved ?? null;

  const meta = useMemo(() => {
    if (!title || !mediaType) return '';
    const runtime = details ? runtimeLabel(details.runtime, mediaType) : runtimeLabel(saved?.runtime ?? null, mediaType);
    const seasons =
      details?.seasonCount && mediaType === 'tv'
        ? `${details.seasonCount} season${details.seasonCount === 1 ? '' : 's'}`
        : null;
    return metaLine(mediaLabel(mediaType), year(title.releaseDate), seasons, runtime);
  }, [title, details, saved, mediaType]);

  const genres = details?.genres ?? saved?.genres ?? [];

  if (!isValidRoute) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>That title link looks malformed.</Text>
      </View>
    );
  }

  if (isLoading && !title) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  if (!title) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error ?? 'Could not load this title.'}</Text>
      </View>
    );
  }

  const backdrop = backdropUrl(title.backdropPath);

  const confirmRemove = () => {
    Alert.alert('Remove from library?', `"${title.title}" will be deleted from Showtime.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await remove(mediaType, tmdbId);
          router.back();
        },
      },
    ]);
  };

  return (
    <>
      <Stack.Screen options={{ title: '' }} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {backdrop ? (
          <View style={styles.backdropWrap}>
            <Image source={{ uri: backdrop }} style={styles.backdrop} contentFit="cover" transition={200} />
            <View style={styles.backdropScrim} />
          </View>
        ) : null}

        <View style={styles.header}>
          <Poster path={title.posterPath} title={title.title} width={104} />
          <View style={styles.headerBody}>
            <Text style={styles.title}>{title.title}</Text>
            {meta ? <Text style={styles.meta}>{meta}</Text> : null}
            {title.voteAverage ? <Text style={styles.rating}>★ {title.voteAverage.toFixed(1)} on TMDB</Text> : null}
            {saved?.status === 'watched' && relativeDate(saved.watchedAt) ? (
              <Text style={styles.watchedNote}>Watched {relativeDate(saved.watchedAt)}</Text>
            ) : null}
          </View>
        </View>

        {genres.length > 0 ? (
          <View style={styles.genreRow}>
            {genres.map((genre) => (
              <View key={genre} style={styles.genreChip}>
                <Text style={styles.genreLabel}>{genre}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.actions}>
          {!saved ? (
            <>
              <Button label="Add to watchlist" onPress={() => addToWatchlist(title)} style={styles.actionGrow} />
              <Button
                label="Mark watched"
                variant="secondary"
                onPress={() => markWatched(title)}
                style={styles.actionGrow}
              />
            </>
          ) : saved.status === 'watchlist' ? (
            <>
              <Button label="Mark watched" onPress={() => markWatched(title)} style={styles.actionGrow} />
              <Button label="Remove" variant="danger" onPress={confirmRemove} style={styles.actionGrow} />
            </>
          ) : (
            <>
              <Button
                label="Move to watchlist"
                variant="secondary"
                onPress={() => moveToWatchlist(title)}
                style={styles.actionGrow}
              />
              <Button label="Remove" variant="danger" onPress={confirmRemove} style={styles.actionGrow} />
            </>
          )}
        </View>

        {title.overview ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Overview</Text>
            <Text style={styles.overview}>{title.overview}</Text>
          </View>
        ) : null}

        {error ? <Text style={styles.staleNote}>{error} Showing your saved copy.</Text> : null}
      </ScrollView>
    </>
  );
}

/** `StyleSheet.absoluteFillObject` is gone from the RN 0.86 typings. */
const FILL = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } as const;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    paddingBottom: spacing.xxl * 2,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
    padding: spacing.xl,
  },
  errorText: {
    color: colors.textMuted,
    fontSize: 15,
    textAlign: 'center',
  },
  backdropWrap: {
    height: 180,
    marginBottom: -spacing.xxl,
  },
  backdrop: {
    ...FILL,
    opacity: 0.5,
  },
  backdropScrim: {
    ...FILL,
    backgroundColor: colors.bg,
    opacity: 0.35,
  },
  header: {
    flexDirection: 'row',
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  headerBody: {
    flex: 1,
    gap: spacing.xs,
    justifyContent: 'flex-end',
    paddingBottom: spacing.xs,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
  },
  meta: {
    color: colors.textMuted,
    fontSize: 13,
  },
  rating: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '600',
  },
  watchedNote: {
    color: colors.watched,
    fontSize: 13,
    fontWeight: '600',
  },
  genreRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  genreChip: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md - 2,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  genreLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
  },
  actionGrow: {
    flex: 1,
  },
  section: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    gap: spacing.sm,
  },
  sectionTitle: {
    color: colors.textFaint,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  overview: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 22,
  },
  staleNote: {
    color: colors.textFaint,
    fontSize: 12,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
});
