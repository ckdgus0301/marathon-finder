// 러닝 결산: 한 해 완주 기록을 카드 한 장으로 정리해 이미지로 공유한다
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Chip } from '@/components/Chip';
import { MainButton } from '@/components/my/common';
import { RegionTileMap } from '@/components/RegionTileMap';
import { todayKST, useRaceData } from '@/data/races';
import { fmtPace, fmtTime } from '@/lib/calc';
import { recDistLabel, recordStore } from '@/lib/records';
import { shareCard } from '@/lib/shareCard';
import { colors } from '@/lib/theme';
import { fmtHours, recordYears, yearStats } from '@/lib/yearReview';

type Theme = 'blue' | 'night' | 'light';
interface ThemeColors {
  bg: string;
  text: string;
  sub: string;
  box: string;
  accent: string;
  tileOn: string;
  tileOff: string;
  tileOnText: string;
  tileOffText: string;
  barOff: string;
}
const THEMES: Record<Theme, ThemeColors> = {
  blue: {
    bg: '#2F7BF5', text: '#FFFFFF', sub: '#D3E3FF', box: 'rgba(255,255,255,0.14)', accent: '#FFFFFF',
    tileOn: '#FFFFFF', tileOff: 'rgba(255,255,255,0.16)', tileOnText: '#2F7BF5', tileOffText: '#BFD5FF', barOff: 'rgba(255,255,255,0.22)',
  },
  night: {
    bg: '#11151C', text: '#FFFFFF', sub: '#8E97A5', box: '#1D2430', accent: '#7FB0FF',
    tileOn: '#7FB0FF', tileOff: '#232A35', tileOnText: '#11151C', tileOffText: '#5F6876', barOff: '#232A35',
  },
  light: {
    bg: '#FFFFFF', text: '#14181F', sub: '#7A828E', box: '#F2F5F9', accent: '#2F7BF5',
    tileOn: '#2F7BF5', tileOff: '#EEF1F5', tileOnText: '#FFFFFF', tileOffText: '#A3AAB5', barOff: '#E6E9EE',
  },
};
const THEME_LABEL: [Theme, string][] = [
  ['blue', '블루'],
  ['night', '나이트'],
  ['light', '라이트'],
];

export default function YearReviewScreen() {
  const { year: yParam } = useLocalSearchParams<{ year?: string }>();
  useRaceData();
  const records = recordStore.use();
  const years = recordYears(records);
  const thisYear = todayKST().slice(0, 4);
  const [year, setYear] = useState(() =>
    yParam && years.includes(yParam) ? yParam : years.includes(thisYear) ? thisYear : (years[0] ?? thisYear),
  );
  const [theme, setTheme] = useState<Theme>('blue');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const card = useRef<any>(null);
  const s = useMemo(() => yearStats(records, year), [records, year]);
  const c = THEMES[theme];

  if (!records.length) {
    return (
      <View style={st.empty}>
        <Ionicons name="trophy-outline" size={52} color={colors.brand} />
        <Text style={st.emptyTitle}>완주 기록을 남기면 결산을 만들어 드려요</Text>
        <Text style={st.emptySub}>대회를 마친 뒤 기록을 추가해 보세요.</Text>
        <View style={{ alignSelf: 'stretch' }}>
          <MainButton label="기록 추가" icon="add" onPress={() => router.push('/record-edit')} />
        </View>
      </View>
    );
  }

  const visited = Object.keys(s.regions).length;
  const maxMonth = Math.max(1, ...s.months);
  const share = async () => {
    try {
      await shareCard(card);
    } catch {
      Alert.alert('이미지를 만들지 못했어요', '잠시 후 다시 시도해 주세요.');
    }
  };
  const stats: [string, string][] = [
    ['총 거리', `${s.km}km`],
    ['총 시간', fmtHours(s.sec)],
    ['평균 페이스', s.pace ? `${fmtPace(s.pace)}/km` : '-'],
    ['최고 기록 경신', s.pbs.length ? `${s.pbs.length}개 종목` : '-'],
  ];

  return (
    <ScrollView contentContainerStyle={st.container}>
      {years.length > 1 && (
        <View style={st.chips}>
          {years.map((y) => (
            <Chip key={y} label={`${y}년`} active={y === year} onPress={() => setYear(y)} />
          ))}
        </View>
      )}

      <View style={st.previewWrap}>
        <View ref={card} collapsable={false} style={[st.card, { backgroundColor: c.bg }]}>
          <View style={st.head}>
            <Text style={[st.brand, { color: c.accent }]}>42.195</Text>
            <Text style={[st.recap, { color: c.sub }]}>{year} RUNNING RECAP</Text>
          </View>
          <Text style={[st.big, { color: c.text }]}>{s.count ? `${s.count}번의 완주` : '기록 없음'}</Text>
          <Text style={[st.bigSub, { color: c.sub }]}>{year}년 나의 러닝 결산</Text>

          <View style={st.grid}>
            {stats.map(([l, v]) => (
              <View key={l} style={[st.box, { backgroundColor: c.box }]}>
                <Text style={[st.boxLabel, { color: c.sub }]}>{l}</Text>
                <Text style={[st.boxVal, { color: c.text }]}>{v}</Text>
              </View>
            ))}
          </View>

          {!!s.byDist.length && (
            <Text style={[st.dists, { color: c.sub }]}>{s.byDist.map((d) => `${d.label} ${d.n}회`).join(' · ')}</Text>
          )}
          {s.pbs.map((p) => (
            <Text key={p.dist} style={[st.pb, { color: c.text }]}>
              🏅 {recDistLabel(p.dist)} {fmtTime(p.rec.sec)}{' '}
              <Text style={{ color: c.sub }}>{p.cut ? `(${fmtTime(p.cut)} 단축)` : '(첫 완주)'}</Text>
            </Text>
          ))}

          <View style={st.mapRow}>
            <RegionTileMap
              counts={s.regions}
              size={36}
              gap={4}
              on={c.tileOn}
              off={c.tileOff}
              onText={c.tileOnText}
              offText={c.tileOffText}
            />
            <View style={{ flex: 1, gap: 8 }}>
              <Text style={[st.mapTitle, { color: c.sub }]}>완주 지도</Text>
              <Text style={[st.mapNum, { color: c.text }]}>
                {visited}
                <Text style={[st.mapUnit, { color: c.sub }]}> 개 시도</Text>
              </Text>
              {s.overseas > 0 && <Text style={[st.mapSub, { color: c.sub }]}>해외 {s.overseas}회</Text>}
              {s.fastest && (
                <Text style={[st.mapSub, { color: c.sub }]}>
                  가장 빠른 페이스{'\n'}
                  <Text style={[st.mapStrong, { color: c.text }]}>{fmtPace(s.fastest.pace)}/km</Text>
                </Text>
              )}
              {s.longest && (
                <Text style={[st.mapSub, { color: c.sub }]} numberOfLines={3}>
                  가장 긴 레이스{'\n'}
                  <Text style={[st.mapStrong, { color: c.text }]}>{s.longest.name}</Text>
                </Text>
              )}
            </View>
          </View>

          <View style={st.months}>
            {s.months.map((n, i) => (
              <View key={i} style={st.monthCol}>
                <View style={[st.monthBar, { height: 4 + (n / maxMonth) * 30, backgroundColor: n ? c.accent : c.barOff }]} />
                <Text style={[st.monthLabel, { color: c.sub }]}>{i + 1}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Text style={st.label}>테마</Text>
        <View style={st.chips}>
          {THEME_LABEL.map(([t, l]) => (
            <Chip key={t} label={l} active={theme === t} onPress={() => setTheme(t)} />
          ))}
        </View>
      </View>

      <Pressable style={st.shareBtn} onPress={share}>
        <Ionicons name="share-outline" size={19} color="#fff" />
        <Text style={st.shareText}>이미지로 저장 · 공유</Text>
      </Pressable>

      {s.unknown > 0 && (
        <Text style={st.note}>
          지역을 모르는 기록 {s.unknown}개는 지도에서 빠졌어요. 마이 › 기록에서 기록을 눌러 지역을 골라 주세요.
        </Text>
      )}
      <Text style={st.note}>기록장에 남긴 대회 기록으로 만들어요. 최고 기록 경신은 그해 종목별로 가장 좋은 기록 기준이에요.</Text>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 40 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  label: { fontSize: 15, fontWeight: '700', color: colors.text },
  previewWrap: { backgroundColor: '#EEF1F5', borderRadius: 20, padding: 12 },
  card: { borderRadius: 18, padding: 20, gap: 6 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  brand: { fontSize: 13, fontWeight: '900', letterSpacing: 1 },
  recap: { fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  big: { fontSize: 34, fontWeight: '900', letterSpacing: -1 },
  bigSub: { fontSize: 13, fontWeight: '600', marginBottom: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  box: { width: '48%', flexGrow: 1, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14 },
  boxLabel: { fontSize: 11, fontWeight: '700' },
  boxVal: { fontSize: 19, fontWeight: '900', marginTop: 3 },
  dists: { fontSize: 13, fontWeight: '700', marginTop: 8 },
  pb: { fontSize: 15, fontWeight: '800' },
  mapRow: { flexDirection: 'row', gap: 16, marginTop: 14, alignItems: 'flex-start' },
  mapTitle: { fontSize: 12, fontWeight: '800' },
  mapNum: { fontSize: 30, fontWeight: '900' },
  mapUnit: { fontSize: 13, fontWeight: '700' },
  mapSub: { fontSize: 12, fontWeight: '600', lineHeight: 18 },
  mapStrong: { fontSize: 14, fontWeight: '800' },
  months: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 16 },
  monthCol: { alignItems: 'center', gap: 4, width: 16 },
  monthBar: { width: 10, borderRadius: 3 },
  monthLabel: { fontSize: 9, fontWeight: '700' },
  shareBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 52, borderRadius: 14, backgroundColor: colors.brand },
  shareText: { fontSize: 16, fontWeight: '700', color: '#fff' },
  note: { fontSize: 12, color: colors.textMuted, lineHeight: 18 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: colors.text, textAlign: 'center' },
  emptySub: { fontSize: 14, color: colors.textSub, textAlign: 'center' },
});
