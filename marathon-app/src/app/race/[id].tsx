import { Stack, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { Linking, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { DistTags } from '@/components/DistTags';
import { StatusBadge } from '@/components/StatusBadge';
import { findRace, sourceName, useRaceData } from '@/data/races';
import { ddayLabel, formatDate } from '@/lib/date';
import { toggleFavorite, useFavorites } from '@/lib/favorites';
import { colors } from '@/lib/theme';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.rowValue}>
        {typeof children === 'string' ? <Text style={styles.rowText}>{children}</Text> : children}
      </View>
    </View>
  );
}

function Button({
  label,
  onPress,
  filled,
}: {
  label: string;
  onPress: () => void;
  filled?: boolean;
}) {
  return (
    <Pressable style={[styles.button, filled ? styles.buttonFill : styles.buttonOutline]} onPress={onPress}>
      <Text style={[styles.buttonText, !filled && styles.buttonTextOutline]}>{label}</Text>
    </Pressable>
  );
}

const naverSearch = (q: string) => `https://search.naver.com/search.naver?query=${encodeURIComponent(q)}`;
const naverMap = (q: string) => `https://map.naver.com/p/search/${encodeURIComponent(q)}`;

export default function RaceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  useRaceData();
  const race = findRace(id);
  const favorites = useFavorites();

  if (!race) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>대회 정보를 찾을 수 없습니다.</Text>
      </View>
    );
  }

  const favorite = favorites.has(race.id);
  const ovs = race.kind === 'ovs';
  const past = race.kind === 'past';
  const dd = ddayLabel(race.date);
  const place = race.location ?? (ovs ? race.city : undefined);
  const mapQuery = race.location ? `${race.region ?? ''} ${race.location}`.trim() : undefined;

  const shareText = [
    race.name,
    `${formatDate(race.date, true)}${place ? ` · ${place}` : ''}`,
    `종목: ${race.dist}`,
    race.registration ? `접수: ${race.registration.start} ~ ${race.registration.end}` : '',
    race.homepage ?? '',
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: ovs ? '해외 대회' : past ? '지난 대회' : '대회 정보' }} />

      <View style={styles.card}>
        <View style={styles.badgeRow}>
          <Text style={[styles.dd, dd === '종료' && styles.ddPast]}>{dd}</Text>
          {race.kind === 'dom' && race.registration && <StatusBadge registration={race.registration} />}
        </View>
        <Text style={[styles.title, race.cancelled && styles.cancelled]}>{race.name}</Text>
        {race.cancelled && (
          <Text style={styles.cx}>⚠ 취소로 표시한 출처가 있습니다. 공식 공지를 꼭 확인하세요.</Text>
        )}
        <DistTags tags={race.tags} major={race.major} />

        <View style={styles.rows}>
          <Row label="일정">{formatDate(race.date, true)}</Row>
          <Row label={ovs ? '도시' : '장소'}>
            <Text style={styles.rowText}>
              {ovs ? `${race.continent} · ${race.city}` : place ?? `${race.region} (상세 장소 미확인)`}
            </Text>
            {mapQuery && (
              <Pressable onPress={() => Linking.openURL(naverMap(mapQuery))}>
                <Text style={styles.link}>지도에서 보기 ›</Text>
              </Pressable>
            )}
          </Row>
          {!ovs && <Row label="지역">{race.region ?? '-'}</Row>}
          <Row label="코스">{race.dist}</Row>
          {!ovs && !past && (
            <Row label="접수기간">
              {race.registration
                ? `${formatDate(race.registration.start)} ~ ${formatDate(race.registration.end)}`
                : '공식 홈페이지에서 확인'}
            </Row>
          )}
          {!ovs && !past && <Row label="참가비">{race.fee ?? '공식 홈페이지에서 확인'}</Row>}
          {race.organizer && <Row label="주최">{race.organizer}</Row>}
          {race.size && <Row label="규모">{race.size}</Row>}
          {race.note && (
            <Row label="참고">
              <Text style={[styles.rowText, { color: colors.warn }]}>{race.note}</Text>
            </Row>
          )}
        </View>
      </View>

      {race.notes && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>대회 안내</Text>
          <Text style={styles.notes}>{race.notes}</Text>
        </View>
      )}

      {!!race.timing?.length && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>✓ 계측 · 기록 조회</Text>
          {race.timing.map((t) => (
            <Pressable key={t.url} onPress={() => Linking.openURL(t.url)}>
              <Text style={styles.link}>{t.site}에서 기록 조회 ›</Text>
            </Pressable>
          ))}
        </View>
      )}

      <Button
        filled={!favorite}
        label={favorite ? '★ 즐겨찾기 해제' : '☆ 즐겨찾기 추가'}
        onPress={() => toggleFavorite(race.id)}
      />
      {race.homepage && (
        <Button label="공식 홈페이지 / 접수 ›" onPress={() => Linking.openURL(race.homepage!)} />
      )}
      <Button
        label={past ? '결과·후기 검색 ›' : '접수·요강 검색 ›'}
        onPress={() => Linking.openURL(naverSearch(ovs ? `${race.name} ${race.date.slice(0, 4)}` : race.name))}
      />
      <Button label="공유하기" onPress={() => Share.share({ message: shareText })} />

      {!!race.src?.length && (
        <Text style={styles.src}>출처: {race.src.map(sourceName).join(' · ')}</Text>
      )}
      <Text style={styles.src}>
        일정·장소·참가비는 바뀔 수 있습니다. 참가 전 반드시 주최 측 공식 안내를 확인하세요.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 14, gap: 10, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 15,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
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
  title: { fontSize: 20, fontWeight: '700', color: colors.text },
  cancelled: { textDecorationLine: 'line-through', opacity: 0.7 },
  cx: { fontSize: 13, fontWeight: '600', color: colors.cancelText },
  rows: { marginTop: 4 },
  row: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  rowLabel: { width: 72, fontSize: 14, color: colors.textMuted },
  rowValue: { flex: 1, gap: 4 },
  rowText: { fontSize: 14, color: colors.text, lineHeight: 20 },
  link: { fontSize: 14, color: colors.brand, fontWeight: '600', paddingVertical: 2 },
  notes: { fontSize: 14, color: colors.textSub, lineHeight: 21 },
  button: { borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  buttonFill: { backgroundColor: colors.brand },
  buttonOutline: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.brand },
  buttonText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  buttonTextOutline: { color: colors.brand },
  src: { fontSize: 12, color: colors.textMuted, lineHeight: 18 },
  muted: { fontSize: 14, color: colors.textMuted },
});
