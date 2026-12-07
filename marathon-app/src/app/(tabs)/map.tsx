import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView as RNWebView } from 'react-native-webview';

// react-native-webview 타입이 React 19 타입과 맞지 않아 느슨하게 사용
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const WebView = RNWebView as any;
type WebViewHandle = { injectJavaScript: (js: string) => void };
import { distChips } from '@/components/RaceCard';
import { findRace, type Race, racesFor, REGIONS, todayKST, useRaceData } from '@/data/races';
import { ddayLabel, registrationStatus, shortDate, STATUS_SHORT } from '@/lib/date';
import { toggleFavorite, useFavorites } from '@/lib/favorites';
import { MAP_USER_AGENT, MAP_HTML, REGION_CENTER } from '@/lib/mapHtml';
import { colors, shadow } from '@/lib/theme';

type Period = 'all' | 'month' | 'next' | 'open';
const PERIODS: [Period, string][] = [
  ['all', '전체'],
  ['month', '이번 달'],
  ['next', '다음 달'],
  ['open', '접수중'],
];

// 좌표가 없는 대회는 지역 중심 근처에 고르게 흩어 놓는다 (이름으로 정해지는 고정 위치)
function spread(name: string): [number, number] {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const a = ((h % 360) * Math.PI) / 180;
  const r = 0.03 + ((h >> 9) % 100) / 1600;
  return [Math.sin(a) * r, Math.cos(a) * r];
}

export default function MapScreen() {
  const updated = useRaceData();
  const favorites = useFavorites();
  const web = useRef<WebViewHandle>(null);
  const [ready, setReady] = useState(false);
  const [period, setPeriod] = useState<Period>('all');
  const [region, setRegion] = useState('');
  const [picked, setPicked] = useState<Race | null>(null);

  const races = useMemo(() => {
    const today = todayKST();
    const ym = today.slice(0, 7);
    const n = new Date(`${ym}-01T00:00:00`);
    n.setMonth(n.getMonth() + 1);
    const next = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}`;
    return racesFor('dom').filter((r) => {
      if (r.cancelled) return false;
      if (period === 'month') return r.date.startsWith(ym);
      if (period === 'next') return r.date.startsWith(next);
      if (period === 'open') {
        const k = r.registration && registrationStatus(r.registration).kind;
        return k === 'open' || k === 'urgent';
      }
      return true;
    });
  }, [updated, period]);

  const regionCounts = useMemo(() => {
    const c: Record<string, number> = {};
    races.forEach((r) => r.region && (c[r.region] = (c[r.region] ?? 0) + 1));
    return REGIONS.filter((r) => c[r]).sort((a, b) => c[b] - c[a]).map((r) => [r, c[r]] as const);
  }, [races]);

  const points = useMemo(
    () =>
      races
        .map((r) => {
          if (r.geo) return { id: r.id, lat: r.geo.lat, lng: r.geo.lng, exact: true };
          const c = r.region ? REGION_CENTER[r.region] : undefined;
          if (!c) return null;
          const [dy, dx] = spread(r.name);
          return { id: r.id, lat: c[0] + dy, lng: c[1] + dx, exact: false };
        })
        .filter(Boolean),
    [races],
  );

  useEffect(() => {
    if (!ready) return;
    web.current?.injectJavaScript(`window.setRaces(${JSON.stringify(points)}); true;`);
    setPicked(null);
  }, [ready, points]);

  const focus = (r: string) => {
    if (region === r) {
      setRegion('');
      web.current?.injectJavaScript('window.resetView(); true;');
      return;
    }
    setRegion(r);
    const [lat, lng] = REGION_CENTER[r];
    const zoom = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종'].includes(r) ? 11 : 9;
    web.current?.injectJavaScript(`window.focusRegion(${lat}, ${lng}, ${zoom}); true;`);
  };

  const status = picked?.registration ? registrationStatus(picked.registration) : null;
  const fav = picked ? favorites.has(picked.id) : false;

  return (
    <View style={styles.screen}>
      <WebView
        ref={web}
        source={{ html: MAP_HTML, baseUrl: 'https://marathonfinder.app/' }}
        originWhitelist={['*']}
        style={styles.map}
        onMessage={(e: { nativeEvent: { data: string } }) => {
          const m = JSON.parse(e.nativeEvent.data);
          if (m.type === 'ready') setReady(true);
          if (m.type === 'race') setPicked(findRace(m.id) ?? null);
          if (m.type === 'blank') setPicked(null);
        }}
        setSupportMultipleWindows={false}
        userAgent={MAP_USER_AGENT}
      />
      {!ready && (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.brand} />
          <Text style={styles.loadingText}>지도를 불러오는 중</Text>
        </View>
      )}

      {/* 위쪽: 기간 + 지역 */}
      <SafeAreaView edges={['top']} style={styles.overlayTop} pointerEvents="box-none">
        <View style={styles.titleRow}>
          <Text style={styles.title}>대회 지도</Text>
          <Text style={styles.titleCount}>
            <Text style={{ color: colors.brand }}>{races.length}</Text>개 대회
          </Text>
        </View>
        <View style={styles.segWrap}>
          {PERIODS.map(([p, l]) => (
            <Pressable key={p} style={[styles.seg, period === p && styles.segOn]} onPress={() => setPeriod(p)}>
              <Text style={[styles.segText, period === p && styles.segTextOn]}>{l}</Text>
            </Pressable>
          ))}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {regionCounts.map(([r, n]) => (
            <Pressable key={r} style={[styles.chip, region === r && styles.chipOn]} onPress={() => focus(r)}>
              <Text style={[styles.chipText, region === r && styles.chipTextOn]}>{r}</Text>
              <Text style={[styles.chipNum, region === r && styles.chipTextOn]}>{n}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </SafeAreaView>

      {/* 오른쪽 아래: 전국 보기 */}
      <Pressable
        style={[styles.fab, picked && { bottom: 196 }]}
        onPress={() => {
          setRegion('');
          web.current?.injectJavaScript('window.resetView(); true;');
        }}
      >
        <Ionicons name="scan-outline" size={22} color={colors.brand} />
      </Pressable>

      {/* 아래: 고른 대회 */}
      {picked && (
        <View style={styles.sheet}>
          <View style={styles.sheetTop}>
            <Text style={styles.sheetDate}>
              {shortDate(picked.date)} · <Text style={{ color: colors.brand }}>{ddayLabel(picked.date)}</Text>
            </Text>
            <Pressable onPress={() => toggleFavorite(picked.id)} hitSlop={10}>
              <Ionicons name={fav ? 'heart' : 'heart-outline'} size={24} color={fav ? colors.heart : colors.textMuted} />
            </Pressable>
          </View>
          <Text style={styles.sheetName} numberOfLines={1}>
            {picked.name}
          </Text>
          <Text style={styles.sheetMeta} numberOfLines={1}>
            {picked.location ?? `${picked.region} (상세 위치 미확인)`} · {distChips(picked).join(' · ')}
          </Text>
          <View style={styles.sheetBottom}>
            {status && (
              <Text style={[styles.badge, styles[status.kind]]}>{STATUS_SHORT[status.kind]}</Text>
            )}
            <View style={{ flex: 1 }} />
            <Link href={{ pathname: '/race/[id]', params: { id: picked.id } }} asChild>
              <Pressable style={styles.detailBtn}>
                <Text style={styles.detailText}>대회 정보</Text>
                <Ionicons name="chevron-forward" size={16} color="#fff" />
              </Pressable>
            </Link>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#EEF1F4' },
  map: { flex: 1, backgroundColor: '#EEF1F4' },
  loading: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 8 },
  loadingText: { fontSize: 13, color: colors.textMuted },
  overlayTop: { position: 'absolute', top: 0, left: 0, right: 0 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.card,
    borderRadius: 16,
    ...shadow,
  },
  title: { fontSize: 18, fontWeight: '800', color: colors.text },
  titleCount: { fontSize: 14, fontWeight: '700', color: colors.textSub },
  segWrap: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 8,
    padding: 4,
    backgroundColor: colors.card,
    borderRadius: 14,
    ...shadow,
  },
  seg: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 10 },
  segOn: { backgroundColor: colors.text },
  segText: { fontSize: 14, fontWeight: '600', color: colors.textSub },
  segTextOn: { color: '#fff' },
  chips: { gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.card,
    ...shadow,
  },
  chipOn: { backgroundColor: colors.brand },
  chipText: { fontSize: 14, fontWeight: '700', color: colors.text },
  chipNum: { fontSize: 14, fontWeight: '800', color: colors.brand },
  chipTextOn: { color: '#fff' },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 20,
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  sheet: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 18,
    gap: 6,
    ...shadow,
    shadowOpacity: 0.14,
    elevation: 6,
  },
  sheetTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sheetDate: { fontSize: 13, fontWeight: '700', color: colors.textSub },
  sheetName: { fontSize: 18, fontWeight: '800', color: colors.text },
  sheetMeta: { fontSize: 14, color: colors.textSub },
  sheetBottom: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  badge: { fontSize: 13, fontWeight: '700', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, overflow: 'hidden' },
  before: { backgroundColor: colors.beforeBg, color: colors.beforeText },
  open: { backgroundColor: colors.openBg, color: colors.openText },
  urgent: { backgroundColor: colors.urgentBg, color: colors.urgentText },
  closed: { backgroundColor: colors.closedBg, color: colors.textMuted },
  detailBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: colors.brand,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  detailText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});
