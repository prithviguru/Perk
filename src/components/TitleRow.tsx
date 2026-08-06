import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '../theme';
import { Poster } from './Poster';

type Props = {
  title: string;
  posterPath: string | null;
  meta?: string | null;
  /** Secondary line under the meta line, e.g. "Watched 3 days ago". */
  footnote?: string | null;
  trailing?: ReactNode;
  onPress?: () => void;
};

const POSTER_WIDTH = 62;

export function TitleRow({ title, posterPath, meta, footnote, trailing, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <Poster path={posterPath} title={title} width={POSTER_WIDTH} />

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        {meta ? <Text style={styles.meta}>{meta}</Text> : null}
        {footnote ? <Text style={styles.footnote}>{footnote}</Text> : null}
      </View>

      {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
  },
  rowPressed: {
    backgroundColor: colors.surface,
  },
  body: {
    flex: 1,
    gap: 3,
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  meta: {
    color: colors.textMuted,
    fontSize: 13,
  },
  footnote: {
    color: colors.textFaint,
    fontSize: 12,
  },
  trailing: {
    marginLeft: spacing.xs,
  },
});
