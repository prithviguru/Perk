import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '../theme';
import type { MediaType } from '../types';

export type MediaFilter = 'all' | MediaType;

const OPTIONS: { value: MediaFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'movie', label: 'Movies' },
  { value: 'tv', label: 'TV' },
];

type Props = {
  value: MediaFilter;
  onChange: (value: MediaFilter) => void;
  counts: Record<MediaFilter, number>;
};

export function FilterChips({ value, onChange, counts }: Props) {
  return (
    <View style={styles.row}>
      {OPTIONS.map((option) => {
        const isActive = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            style={({ pressed }) => [styles.chip, isActive && styles.chipActive, pressed && styles.chipPressed]}
          >
            <Text style={[styles.label, isActive && styles.labelActive]}>
              {option.label} {counts[option.value]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  chip: {
    paddingVertical: spacing.sm - 2,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.surfaceHigh,
    borderColor: colors.accent,
  },
  chipPressed: {
    opacity: 0.7,
  },
  label: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  labelActive: {
    color: colors.text,
  },
});
