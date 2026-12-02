import { StyleSheet, Text, View } from 'react-native';
import { DIST_LABEL, type Dist } from '@/data/races';
import { colors, distColor } from '@/lib/theme';

export function DistTags({ tags, major }: { tags: Dist[]; major?: boolean }) {
  const shown = tags.filter((t) => t !== 'etc');
  if (!shown.length && !major) return null;
  return (
    <View style={styles.row}>
      {major && <Text style={[styles.tag, { backgroundColor: colors.major }]}>세계 메이저</Text>}
      {shown.map((t) => (
        <Text key={t} style={[styles.tag, { backgroundColor: distColor[t] }]}>
          {DIST_LABEL[t]}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  tag: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
});
