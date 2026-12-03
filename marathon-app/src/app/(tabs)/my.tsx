import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RaceCard } from '@/components/RaceCard';
import { findRace, getSources, type Race, RECORD_SITES, todayKST, useRaceData } from '@/data/races';
import { registrationStatus } from '@/lib/date';
import { useFavorites } from '@/lib/favorites';
import { refreshRaces } from '@/lib/sync';
import { colors, shadow } from '@/lib/theme';

type Seg = 'up' | 'past' | 'info';

export default function MyScreen() {
  const updated = useRaceData();
  const favorites = useFavorites();
  const [seg, setSeg] = useState<Seg>('up');
  const [msg, setMsg] = useState('');
  const today = todayKST();

  const favRaces = useMemo(
    () =>
      [...favorites]
        .map((id) => findRace(id))
        .filter((r): r is Race => !!r)
        .sort((a, b) => a.date.localeCompare(b.date)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [favorites, updated],
  );
  const upcoming = favRaces.filter((r) => r.date >= today);
  const past = favRaces.filter((r) => r.date < today).reverse();
  const openCount = upcoming.filter((r) => {
    if (!r.registration) return false;
    const k = registrationStatus(r.registration).kind;
    return k === 'open' || k === 'urgent';
  }).length;

  const list = seg === 'up' ? upcoming : past;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.top}>
        <Text style={styles.topTitle}>마이</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.card, styles.profile]}>
          <View style={styles.avatar}>
            <Ionicons name="walk" size={30} color={colors.brand} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.hello}>러너님, 반가워요</Text>
            <Text style={styles.helloSub}>관심 대회를 모아 D-day와 접수 상태를 확인하세요</Text>
          </View>
        </View>

        <View style={[styles.card, styles.stats]}>
          {(
            [
              ['다가오는 대회', upcoming.length],
              ['접수중', openCount],
              ['지난 대회', past.length],
            ] as const
          ).map(([l, n], i) => (
            <View key={l} style={[styles.stat, i > 0 && styles.statLine]}>
              <Text style={styles.statNum}>{n}</Text>
              <Text style={styles.statLabel}>{l}</Text>
            </View>
          ))}
        </View>

        <View style={styles.tabs}>
          {(
            [
              ['up', '관심 대회'],
              ['past', '지난 관심 대회'],
              ['info', '정보'],
            ] as const
          ).map(([k, l]) => (
            <Pressable key={k} style={styles.tab} onPress={() => setSeg(k)}>
              <Text style={[styles.tabText, seg === k && styles.tabTextOn]}>{l}</Text>
              <View style={[styles.tabLine, seg === k && styles.tabLineOn]} />
            </Pressable>
          ))}
        </View>

        {seg !== 'info' ? (
          list.length ? (
            list.map((r) => (
              <View key={r.id} style={styles.item}>
                <RaceCard race={r} favorite />
              </View>
            ))
          ) : (
            <View style={[styles.card, styles.empty]}>
              <Ionicons name="heart-outline" size={36} color={colors.textMuted} />
              <Text style={styles.emptyText}>
                {seg === 'up' ? '저장한 관심 대회가 없어요.\n대회 카드의 ♡를 눌러 보세요.' : '지난 관심 대회가 없어요.'}
              </Text>
              {seg === 'up' && (
                <Pressable style={styles.mainBtn} onPress={() => router.navigate('/races')}>
                  <Text style={styles.mainBtnText}>대회일정 보러 가기</Text>
                </Pressable>
              )}
            </View>
          )
        ) : (
          <View style={styles.info}>
            <View style={[styles.card, styles.menu]}>
              <Pressable
                style={styles.menuRow}
                onPress={async () => {
                  setMsg('확인 중…');
                  const r = await refreshRaces();
                  setMsg(r === 'updated' ? '최신 일정으로 바꿨어요' : r === 'same' ? '이미 최신이에요' : '인터넷 연결을 확인해 주세요');
                }}
              >
                <Ionicons name="refresh" size={22} color={colors.brand} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.menuText}>대회 일정 새로고침</Text>
                  <Text style={styles.menuSub}>
                    최종 갱신 {updated}
                    {msg ? ` · ${msg}` : ''}
                  </Text>
                </View>
              </Pressable>
              {RECORD_SITES.map((s) => (
                <Pressable key={s.name} style={styles.menuRow} onPress={() => Linking.openURL(s.url)}>
                  <Ionicons name="stopwatch-outline" size={22} color={colors.brand} />
                  <Text style={[styles.menuText, { flex: 1 }]}>{s.name} 기록 조회</Text>
                  <Ionicons name="open-outline" size={18} color={colors.textMuted} />
                </Pressable>
              ))}
            </View>
            <Text style={styles.note}>
              대회 일정은 매일 아침 6시에 여러 일정 사이트를 모아 자동으로 갱신돼요. 일정·접수·참가비는 바뀔 수 있으니
              참가 전 반드시 주최 측 공식 홈페이지에서 확인하세요.{'\n\n'}자료 출처: {getSources().map((s) => s.name).join(' · ')}
              {'\n'}앱 버전 {Constants.expoConfig?.version ?? '-'}
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  top: { alignItems: 'center', paddingVertical: 14, backgroundColor: colors.card },
  topTitle: { fontSize: 20, fontWeight: '800', color: colors.text },
  content: { paddingBottom: 40 },
  card: { backgroundColor: colors.card, borderRadius: 18, ...shadow },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, margin: 16, marginBottom: 0, padding: 18 },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hello: { fontSize: 19, fontWeight: '800', color: colors.text },
  helloSub: { fontSize: 13, color: colors.textSub, marginTop: 3 },
  stats: { flexDirection: 'row', margin: 16, marginBottom: 8, paddingVertical: 18 },
  stat: { flex: 1, alignItems: 'center', gap: 4 },
  statLine: { borderLeftWidth: 1, borderLeftColor: colors.line },
  statNum: { fontSize: 26, fontWeight: '900', color: colors.brand },
  statLabel: { fontSize: 13, color: colors.textSub },
  tabs: { flexDirection: 'row', marginTop: 10, backgroundColor: colors.card },
  tab: { flex: 1, alignItems: 'center', paddingTop: 12 },
  tabText: { fontSize: 15, fontWeight: '600', color: colors.textMuted, paddingBottom: 10 },
  tabTextOn: { color: colors.text, fontWeight: '800' },
  tabLine: { height: 3, alignSelf: 'stretch' },
  tabLineOn: { backgroundColor: colors.brand },
  item: { paddingHorizontal: 16, paddingTop: 12 },
  empty: { alignItems: 'center', gap: 10, margin: 16, padding: 30 },
  emptyText: { fontSize: 15, color: colors.textMuted, textAlign: 'center', lineHeight: 22 },
  mainBtn: { marginTop: 6, backgroundColor: colors.brand, paddingHorizontal: 20, paddingVertical: 11, borderRadius: 12 },
  mainBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  info: { padding: 16, gap: 14 },
  menu: { paddingVertical: 4 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 15 },
  menuText: { fontSize: 16, fontWeight: '600', color: colors.text },
  menuSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  note: { fontSize: 12, color: colors.textMuted, lineHeight: 18, paddingHorizontal: 4 },
});
