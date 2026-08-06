import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { EmptyState } from '../../src/components/EmptyState';
import { FilterChips, type MediaFilter } from '../../src/components/FilterChips';
import { TitleRow } from '../../src/components/TitleRow';
import { useLibrary } from '../../src/db/library';
import { mediaLabel, metaLine, relativeDate, runtimeLabel, year } from '../../src/format';
import { colors, spacing } from '../../src/theme';
import type { LibraryItem } from '../../src/types';

export default function WatchedScreen() {
  const router = useRouter();
  const { watched } = useLibrary();
  const [filter, setFilter] = useState<MediaFilter>('all');

  const counts = useMemo(
    () => ({
      all: watched.length,
      movie: watched.filter((item) => item.mediaType === 'movie').length,
      tv: watched.filter((item) => item.mediaType === 'tv').length,
    }),
    [watched],
  );

  const visible = useMemo(
    () => (filter === 'all' ? watched : watched.filter((item) => item.mediaType === filter)),
    [watched, filter],
  );

  const renderItem = ({ item }: { item: LibraryItem }) => {
    const when = relativeDate(item.watchedAt);
    return (
      <TitleRow
        title={item.title}
        posterPath={item.posterPath}
        meta={metaLine(mediaLabel(item.mediaType), year(item.releaseDate), runtimeLabel(item.runtime, item.mediaType))}
        footnote={when ? `Watched ${when}` : null}
        onPress={() => router.push(`/title/${item.mediaType}/${item.tmdbId}`)}
      />
    );
  };

  if (watched.length === 0) {
    return (
      <View style={styles.container}>
        <EmptyState
          icon="✅"
          title="No history yet"
          message="Mark something as watched from your watchlist and it will show up here."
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
            icon="🎞️"
            title={`No ${filter === 'movie' ? 'movies' : 'shows'} yet`}
            message="Switch filters to see the rest of your history."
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
