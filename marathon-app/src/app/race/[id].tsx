import { Stack, useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { StatusBadge } from '@/components/StatusBadge';
import { SAMPLE_RACES } from '@/data/races';
import { daysUntil, formatDate } from '@/lib/date';
import { toggleFavorite, useFavorites } from '@/lib/favorites';
import { colors } from '@/lib/theme';

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export default function RaceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const race = SAMPLE_RACES.find((r) => r.id === id);
  const favorites = useFavorites();

  if (!race) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>대회 정보를 찾을 수 없습니다.</Text>
      </View>
    );
  }

  const favorite = favorites.has(race.id);
  const raceDays = daysUntil(race.date);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: race.name }} />

      <View style={styles.card}>
        <View style={styles.badgeRow}>
          <StatusBadge registrationEnd={race.registrationEnd} />
          {raceDays >= 0 && <Text style={styles.dday}>대회 D-{raceDays}</Text>}
        </View>
        <Text style={styles.title}>{race.name}</Text>

        <Row label="대회일" value={formatDate(race.date)} />
        <Row label="장소" value={race.location} />
        <Row label="코스" value={race.courses.join(' · ')} />
        <Row label="접수 마감" value={formatDate(race.registrationEnd)} />
        <Row label="참가비" value={race.fee} />
      </View>

      <Pressable
        style={[styles.button, favorite ? styles.buttonOutline : styles.buttonFill]}
        onPress={() => toggleFavorite(race.id)}
      >
        <Text style={[styles.buttonText, favorite && styles.buttonTextOutline]}>
          {favorite ? '★ 즐겨찾기 해제' : '☆ 즐겨찾기 추가'}
        </Text>
      </Pressable>

      {race.homepage ? (
        <Pressable
          style={[styles.button, styles.buttonOutline]}
          onPress={() => Linking.openURL(race.homepage!)}
        >
          <Text style={[styles.buttonText, styles.buttonTextOutline]}>공식 홈페이지 / 접수</Text>
        </Pressable>
      ) : (
        <Text style={styles.muted}>공식 홈페이지 정보가 아직 없습니다.</Text>
      )}

      <Pressable
        style={[styles.button, styles.buttonOutline]}
        onPress={() =>
          Share.share({
            message: `${race.name}\n${formatDate(race.date)} · ${race.location}\n코스: ${race.courses.join(', ')}`,
          })
        }
      >
        <Text style={[styles.buttonText, styles.buttonTextOutline]}>공유하기</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dday: { fontSize: 13, fontWeight: '700', color: colors.brand },
  title: { fontSize: 20, fontWeight: '700', color: colors.text, marginTop: 8, marginBottom: 8 },
  row: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderStrong,
  },
  rowLabel: { width: 80, fontSize: 14, color: colors.textMuted },
  rowValue: { flex: 1, fontSize: 14, color: colors.text },
  button: { borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  buttonFill: { backgroundColor: colors.brand },
  buttonOutline: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.brand },
  buttonText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  buttonTextOutline: { color: colors.brand },
  muted: { fontSize: 13, color: colors.textMuted, textAlign: 'center' },
});
