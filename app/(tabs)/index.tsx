import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Button } from '../../src/components/Button';
import { EmptyState } from '../../src/components/EmptyState';
import { FilterChips, type MediaFilter } from '../../src/components/FilterChips';
import { TitleRow } from '../../src/components/TitleRow';
import { useLibrary } from '../../src/db/library';
import { mediaLabel, metaLine, relativeDate, runtimeLabel, year } from '../../src/format';
import { colors, spacing } from '../../src/theme';
import type { LibraryItem } from '../../src/types';

export default function WatchlistScreen() {
  const router = useRouter();
  const { watchlist, markWatched } = useLibrary();
  const [filter, setFilter] = useState<MediaFilter>('all');

  const counts = useMemo(
    () => ({
      all: watchlist.length,
      movie: watchlist.filter((item) => item.mediaType === 'movie').length,
      tv: watchlist.filter((item) => item.mediaType === 'tv').length,
    }),
    [watchlist],
  );

  const visible = useMemo(
    () => (filter === 'all' ? watchlist : watchlist.filter((item) => item.mediaType === filter)),
    [watchlist, filter],
  );

  const renderItem = ({ item }: { item: LibraryItem }) => (
    <TitleRow
      title={item.title}
      posterPath={item.posterPath}
      meta={metaLine(mediaLabel(item.mediaType), year(item.releaseDate), runtimeLabel(item.runtime, item.mediaType))}
      footnote={relativeDate(item.addedAt) ? `Added ${relativeDate(item.addedAt)}` : null}
      onPress={() => router.push(`/title/${item.mediaType}/${item.tmdbId}`)}
      trailing={<Button label="Watched" size="sm" variant="secondary" onPress={() => markWatched(item)} />}
    />
  );

  if (watchlist.length === 0) {
    return (
      <View style={styles.container}>
        <EmptyState
          icon="🍿"
          title="Nothing queued up"
          message="Search for a movie or show and add it here to build your to-watch list."
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={visible}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        ListHeaderComponent={<FilterChips value={filter} onChange={setFilter} counts={counts} />}
        ListEmptyComponent={
          <EmptyState
            icon="🎬"
            title={`No ${filter === 'movie' ? 'movies' : 'shows'} queued`}
            message="Switch filters or add something new from Search."
          />
        }
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  listContent: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
});
