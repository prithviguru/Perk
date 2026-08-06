import { Image } from 'expo-image';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { posterUrl } from '../api/tmdb';
import { colors, radius } from '../theme';

type Props = {
  path: string | null;
  /** Shown as initials when TMDB has no poster art for the title. */
  title: string;
  width: number;
  style?: StyleProp<ViewStyle>;
};

const POSTER_ASPECT_RATIO = 2 / 3;

function initials(title: string): string {
  return title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
}

export function Poster({ path, title, width, style }: Props) {
  const height = Math.round(width / POSTER_ASPECT_RATIO);
  const uri = posterUrl(path, width > 200 ? 'w500' : 'w342');

  return (
    <View style={[styles.container, { width, height }, style]}>
      {uri ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={180} />
      ) : (
        <Text style={styles.fallback}>{initials(title)}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surfaceHigh,
    borderRadius: radius.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallback: {
    color: colors.textFaint,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 1,
  },
});
