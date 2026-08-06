import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { fetchTrending, hasTmdbCredentials, searchTitles, TmdbError } from '../../src/api/tmdb';
import { Button } from '../../src/components/Button';
import { EmptyState } from '../../src/components/EmptyState';
import { SearchField } from '../../src/components/SearchField';
import { TitleRow } from '../../src/components/TitleRow';
import { useLibrary } from '../../src/db/library';
import { mediaLabel, metaLine, year } from '../../src/format';
import { useDebouncedValue } from '../../src/hooks/useDebouncedValue';
import { colors, spacing } from '../../src/theme';
import type { Title } from '../../src/types';

export default function SearchScreen() {
  const router = useRouter();
  const { getItem, addToWatchlist } = useLibrary();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Title[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const debouncedQuery = useDebouncedValue(query);
  const trimmedQuery = debouncedQuery.trim();

  useEffect(() => {
    if (!hasTmdbCredentials) return;

    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    const load = trimmedQuery
      ? searchTitles(trimmedQuery, controller.signal)
      : fetchTrending(controller.signal);

    load
      .then((titles) => {
        if (controller.signal.aborted) return;
        setResults(titles);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setResults([]);
        setError(cause instanceof TmdbError ? cause.message : 'Something went wrong loading results.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [trimmedQuery]);

  const renderItem = useCallback(
    ({ item }: { item: Title }) => {
      const saved = getItem(item.mediaType, item.tmdbId);

      return (
        <TitleRow
          title={item.title}
          posterPath={item.posterPath}
          meta={metaLine(mediaLabel(item.mediaType), year(item.releaseDate))}
          onPress={() => router.push(`/title/${item.mediaType}/${item.tmdbId}`)}
          trailing={
            saved ? (
              <View style={styles.savedBadge}>
                <Ionicons
                  name={saved.status === 'watched' ? 'checkmark-done' : 'bookmark'}
                  size={14}
                  color={saved.status === 'watched' ? colors.watched : colors.accent}
                />
                <Text style={[styles.savedLabel, saved.status === 'watched' && styles.savedLabelWatched]}>
                  {saved.status === 'watched' ? 'Watched' : 'On list'}
                </Text>
              </View>
            ) : (
              <Button label="Add" size="sm" onPress={() => addToWatchlist(item)} />
            )
          }
        />
      );
    },
    [getItem, addToWatchlist, router],
  );

  if (!hasTmdbCredentials) {
    return (
      <View style={styles.container}>
        <EmptyState
          icon="🔑"
          title="Add a TMDB API key"
          message="Copy .env.example to .env, paste in a free TMDB read access token, then restart the dev server. See the README for the walkthrough."
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SearchField value={query} onChange={setQuery} />

      {!trimmedQuery && !error ? <Text style={styles.sectionLabel}>Trending this week</Text> : null}

      {isLoading && results.length === 0 ? (
        <ActivityIndicator style={styles.loader} color={colors.accent} />
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => `${item.mediaType}:${item.tmdbId}`}
          renderItem={renderItem}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            error ? (
              <EmptyState icon="⚠️" title="Couldn't load results" message={error} />
            ) : trimmedQuery ? (
              <EmptyState icon="🔍" title="No matches" message={`Nothing on TMDB matched "${trimmedQuery}".`} />
            ) : null
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  sectionLabel: {
    color: colors.textFaint,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  loader: {
    marginTop: spacing.xxl,
  },
  listContent: {
    paddingBottom: spacing.xxl,
  },
  savedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minWidth: 92,
    justifyContent: 'center',
  },
  savedLabel: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '600',
  },
  savedLabelWatched: {
    color: colors.watched,
  },
});
