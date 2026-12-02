import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBadge } from '@/components/StatusBadge';
import type { Race } from '@/data/races';
import { formatDate } from '@/lib/date';
import { toggleFavorite } from '@/lib/favorites';
import { colors } from '@/lib/theme';

export function RaceCard({ race, favorite }: { race: Race; favorite: boolean }) {
  return (
    <Link href={{ pathname: '/race/[id]', params: { id: race.id } }} asChild>
      <Pressable style={styles.card}>
        <View style={styles.header}>
          <Text style={styles.date}>{formatDate(race.date)}</Text>
          <View style={styles.headerRight}>
            <StatusBadge registrationEnd={race.registrationEnd} />
            <Pressable
              onPress={() => toggleFavorite(race.id)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={favorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
            >
              <Text style={[styles.star, favorite && styles.starOn]}>
                {favorite ? '★' : '☆'}
              </Text>
            </Pressable>
          </View>
        </View>
        <Text style={styles.title}>{race.name}</Text>
        <Text style={styles.meta}>📍 {race.location}</Text>
        <View style={styles.courseRow}>
          {race.courses.map((c) => (
            <Text key={c} style={styles.courseTag}>
              {c}
            </Text>
          ))}
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  date: { fontSize: 13, color: colors.brand, fontWeight: '600' },
  star: { fontSize: 22, color: colors.textMuted },
  starOn: { color: colors.brand },
  title: { fontSize: 17, fontWeight: '700', marginTop: 6, color: colors.text },
  meta: { fontSize: 13, color: colors.textSub, marginTop: 4 },
  courseRow: { flexDirection: 'row', gap: 6, marginTop: 8 },
  courseTag: {
    fontSize: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: colors.brandSoft,
    color: colors.brand,
    overflow: 'hidden',
  },
});
