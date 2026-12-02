import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DistTags } from '@/components/DistTags';
import { StatusBadge } from '@/components/StatusBadge';
import type { Race } from '@/data/races';
import { ddayLabel, formatDate } from '@/lib/date';
import { toggleFavorite } from '@/lib/favorites';
import { colors } from '@/lib/theme';

export function RaceCard({ race, favorite }: { race: Race; favorite: boolean }) {
  const dd = ddayLabel(race.date);
  const ovs = race.kind === 'ovs';
  const place = ovs
    ? `${race.continent} · ${race.city} · ${race.dist}`
    : `${race.region}${race.location ? ` · ${race.location}` : ''} · ${race.dist}`;

  return (
    <Link href={{ pathname: '/race/[id]', params: { id: race.id } }} asChild>
      <Pressable style={styles.card}>
        <View style={styles.top}>
          <Text style={styles.date}>{formatDate(race.date, ovs)}</Text>
          <View style={styles.topRight}>
            <Text style={[styles.dd, dd === '종료' && styles.ddPast]}>{dd}</Text>
            <Pressable
              onPress={() => toggleFavorite(race.id)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={favorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
            >
              <Text style={[styles.star, favorite && styles.starOn]}>{favorite ? '★' : '☆'}</Text>
            </Pressable>
          </View>
        </View>

        <Text style={[styles.name, race.cancelled && styles.cancelled]}>{race.name}</Text>
        {race.cancelled && <Text style={styles.cx}>⚠ 취소 표시된 출처 있음 · 공식 공지 확인</Text>}
        <Text style={styles.meta} numberOfLines={2}>
          📍 {place}
        </Text>
        {ovs && race.size && <Text style={styles.size}>👥 {race.size}</Text>}
        {race.note && <Text style={styles.note}>⚠ {race.note}</Text>}

        <View style={styles.bottom}>
          <DistTags tags={race.tags} major={race.major} />
          {race.kind === 'dom' && race.registration && (
            <StatusBadge registration={race.registration} />
          )}
          {!!race.timing?.length && <Text style={styles.timing}>✓ 계측</Text>}
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 13,
    borderWidth: 1,
    borderColor: colors.border,
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  date: { fontWeight: '700', fontSize: 14, color: colors.text },
  dd: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.brand,
    backgroundColor: colors.brandSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  ddPast: { color: colors.textSub, backgroundColor: colors.chip },
  star: { fontSize: 22, color: colors.textMuted },
  starOn: { color: colors.brand },
  name: { fontSize: 16, fontWeight: '600', marginTop: 4, color: colors.text },
  cancelled: { textDecorationLine: 'line-through', opacity: 0.7 },
  cx: {
    alignSelf: 'flex-start',
    fontSize: 12,
    fontWeight: '700',
    color: colors.cancelText,
    backgroundColor: colors.cancelBg,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
    marginTop: 4,
  },
  meta: { fontSize: 13, color: colors.textSub, marginTop: 4 },
  size: { fontSize: 13, fontWeight: '600', marginTop: 4, color: colors.text },
  note: { fontSize: 12, color: colors.warn, marginTop: 4 },
  bottom: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center', marginTop: 8 },
  timing: { fontSize: 12, fontWeight: '600', color: colors.major },
});
