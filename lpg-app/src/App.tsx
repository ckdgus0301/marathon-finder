import * as Location from 'expo-location';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator, AppState, FlatList, Linking, Modal, Pressable, RefreshControl, ScrollView,
  Share, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  FUEL, Prices, Station, fetchRemote, getSetting, isHighway, km, loadLocal, priceChange, priceIndex, setSetting, won,
} from './data';
import { APK_URL, checkManually, checkOnLaunch, currentVersion } from './update';

const C = { navy: '#1f3a5f', orange: '#e8590c', bg: '#f3f5f8', line: '#e3e7ec', muted: '#6b7480', green: '#087f5b', red: '#c92a2a' };
type Tab = 'area' | 'near' | 'calc' | 'info';
type Row = { id: string; price: number; dist?: number };

export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const [data, setData] = useState<Prices>(() => loadLocal());
  const [tab, setTab] = useState<Tab>('area');
  const [refreshing, setRefreshing] = useState(false);
  const [netFail, setNetFail] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    const d = await fetchRemote();
    if (d) {
      setData((old) => (d.updated >= old.updated ? d : old));
      setNetFail(false);
    } else setNetFail(true);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    refresh();
    checkOnLaunch();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => sub.remove();
  }, [refresh]);

  const idx = useMemo(() => priceIndex(data), [data]);
  const upd = data.fuel_updated?.[FUEL] ?? data.updated;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.navy }} edges={['top']}>
      <StatusBar style="light" />
      <View style={s.header}>
        <Text style={s.h1}>⛽ 전국 LPG 최저가</Text>
        <Text style={s.hsub}>
          오피넷 공식 가격 · {upd} 기준{netFail ? ' (인터넷 연결 안 됨: 저장된 자료)' : ''}
        </Text>
      </View>
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <ScrollView
          contentContainerStyle={{ padding: 14, paddingBottom: 30 }}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        >
          {tab === 'area' && <AreaTab data={data} />}
          {tab === 'near' && <NearTab data={data} idx={idx} />}
          {tab === 'calc' && <CalcTab />}
          {tab === 'info' && <InfoTab upd={upd} />}
        </ScrollView>
        <SafeAreaView edges={['bottom']} style={s.tabbar}>
          {([['area', '📍', '지역별'], ['near', '🧭', '내 주변'], ['calc', '🧮', '절약 계산'], ['info', 'ℹ️', '정보']] as const).map(([k, ic, t]) => (
            <Pressable key={k} style={s.tabBtn} onPress={() => setTab(k)}>
              <Text style={{ fontSize: 18, opacity: tab === k ? 1 : 0.5 }}>{ic}</Text>
              <Text style={[s.tabTxt, tab === k && { color: C.navy, fontWeight: '700' }]}>{t}</Text>
            </Pressable>
          ))}
        </SafeAreaView>
      </View>
    </SafeAreaView>
  );
}

/* ---------- 지역별 ---------- */
function AreaTab({ data }: { data: Prices }) {
  const sidos = useMemo(() => [...new Set(data.areas.map((a) => a[1]))], [data]);
  const [sido, setSido] = useState<string>(() => getSetting('sido', '경기'));
  const [sgg, setSgg] = useState<string>(() => getSetting('sgg', '평택시'));
  const [pick, setPick] = useState<'sido' | 'sgg' | null>(null);
  const [all, setAll] = useState(false);

  const sggs = data.areas.filter((a) => a[1] === sido);
  const area = sggs.find((a) => a[2] === sgg) ?? sggs[0];
  useEffect(() => {
    if (area && area[2] !== sgg) setSgg(area[2]);
  }, [area, sgg]);
  useEffect(() => {
    setSetting('sido', sido);
    setSetting('sgg', sgg);
    setAll(false);
  }, [sido, sgg]);

  const rows: Row[] = useMemo(
    () => (area ? (data.prices[FUEL]?.[area[0]] ?? []).map(([id, price]) => ({ id, price })).sort((a, b) => a.price - b.price) : []),
    [data, area],
  );
  const change = useMemo(
    () => (area && rows.length ? priceChange(area[0], data.fuel_updated?.[FUEL] ?? data.updated, rows[0].price) : null),
    [area, rows, data],
  );

  return (
    <View>
      <View style={s.card}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Select label="시·도" value={sido} onPress={() => setPick('sido')} />
          <Select label="시·군·구" value={area?.[2] ?? ''} onPress={() => setPick('sgg')} />
        </View>
        {rows.length > 0 && (
          <View style={s.sum}>
            <Text style={{ fontSize: 14 }}>
              {sido} {area?.[2]} LPG 최저가 <Text style={{ color: C.orange, fontSize: 18, fontWeight: '800' }}>{won(rows[0].price)}/L</Text>
            </Text>
            {change && change.diff !== 0 && (
              <Text style={{ fontSize: 13, marginTop: 2, color: change.diff < 0 ? C.green : C.red }}>
                {change.since.slice(5).replace('-', '/')}보다 {change.diff < 0 ? '▼' : '▲'} {Math.abs(change.diff)}원
              </Text>
            )}
          </View>
        )}
      </View>
      <View style={s.card}>
        {rows.length === 0 ? (
          <Text style={s.msg}>이 지역의 LPG 최저가 자료가 없어요. 아래 지도 앱으로 확인해 주세요.</Text>
        ) : (
          <>
            {(all ? rows : rows.slice(0, 10)).map((r, i) => (
              <StationItem key={r.id} rank={i} st={data.stations[r.id]} price={r.price} />
            ))}
            {!all && rows.length > 10 && (
              <Pressable style={s.more} onPress={() => setAll(true)}>
                <Text style={{ color: C.navy, fontSize: 14 }}>더 보기 ({rows.length - 10}곳)</Text>
              </Pressable>
            )}
          </>
        )}
        <MapButtons q={`${sido} ${area?.[2] ?? ''} LPG충전소`} />
        <Text style={s.how}>각 지역에서 가장 싼 LPG 충전소(최대 20곳)만 담겨 있어요. 집 앞 충전소 가격까지 보려면 지도 앱을 이용하세요.</Text>
      </View>

      <Picker
        visible={pick === 'sido'}
        title="시·도 선택"
        items={sidos}
        onClose={() => setPick(null)}
        onPick={(v) => setSido(v)}
      />
      <Picker
        visible={pick === 'sgg'}
        title={`${sido} 시·군·구 선택`}
        items={sggs.map((a) => a[2])}
        onClose={() => setPick(null)}
        onPick={(v) => setSgg(v)}
      />
    </View>
  );
}

/* ---------- 내 주변 ---------- */
function NearTab({ data, idx }: { data: Prices; idx: Map<string, number> }) {
  const [me, setMe] = useState<{ lat: number; lon: number } | null>(() => getSetting('me', null));
  const [r, setR] = useState<number>(() => getSetting('radius', 10));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [all, setAll] = useState(false);

  const locate = useCallback(async () => {
    setBusy(true);
    setErr('');
    try {
      const p = await Location.requestForegroundPermissionsAsync();
      if (p.status !== 'granted') {
        setErr('위치 권한이 없어요. 휴대폰 설정 → 애플리케이션 → LPG 최저가 → 권한에서 위치를 허용해 주세요.');
        return;
      }
      const pos =
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(() => null)) ??
        (await Location.getLastKnownPositionAsync());
      if (!pos) {
        setErr('위치를 찾지 못했어요. 휴대폰의 위치(GPS)가 켜져 있는지 확인해 주세요.');
        return;
      }
      const v = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      setMe(v);
      setSetting('me', v);
    } catch {
      setErr('위치를 찾지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!me) locate();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const rows: Row[] = useMemo(() => {
    if (!me) return [];
    const out: Row[] = [];
    idx.forEach((price, id) => {
      const st = data.stations[id];
      if (!st) return;
      const dist = km(me.lat, me.lon, st[3], st[4]);
      if (dist <= r) out.push({ id, price, dist });
    });
    return out.sort((a, b) => a.price - b.price || a.dist! - b.dist!);
  }, [me, r, idx, data]);

  return (
    <View>
      <View style={s.card}>
        <Pressable style={s.go} onPress={locate} disabled={busy}>
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.goTxt}>📍 지금 내 위치로 찾기</Text>}
        </Pressable>
        <Text style={[s.label, { marginTop: 10 }]}>반경</Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {[5, 10, 20, 30].map((v) => (
            <Pressable
              key={v}
              onPress={() => {
                setR(v);
                setSetting('radius', v);
                setAll(false);
              }}
              style={[s.chip, r === v && s.chipOn]}
            >
              <Text style={{ color: r === v ? '#fff' : '#1d2228' }}>{v}km</Text>
            </Pressable>
          ))}
        </View>
        {!!err && <Text style={[s.msg, { marginTop: 10 }]}>{err}</Text>}
        {me && rows.length > 0 && (
          <View style={s.sum}>
            <Text>
              반경 {r}km 최저가 <Text style={{ color: C.orange, fontSize: 18, fontWeight: '800' }}>{won(rows[0].price)}/L</Text> · {rows.length}곳
            </Text>
          </View>
        )}
      </View>
      {me && (
        <View style={s.card}>
          {rows.length === 0 ? (
            <Text style={s.msg}>반경 {r}km 안에 최저가 자료가 있는 충전소가 없어요. 반경을 넓혀 보세요.</Text>
          ) : (
            <>
              {(all ? rows : rows.slice(0, 15)).map((x, i) => (
                <StationItem key={x.id} rank={i} st={data.stations[x.id]} price={x.price} dist={x.dist} />
              ))}
              {!all && rows.length > 15 && (
                <Pressable style={s.more} onPress={() => setAll(true)}>
                  <Text style={{ color: C.navy, fontSize: 14 }}>더 보기 ({rows.length - 15}곳)</Text>
                </Pressable>
              )}
            </>
          )}
          <Text style={s.how}>
            거리는 직선거리예요. 이 목록은 시·군·구마다 가장 싼 충전소들만 모은 것이라, 주변의 모든 충전소가 나오지는 않아요.
          </Text>
        </View>
      )}
    </View>
  );
}

/* ---------- 절약 계산 ---------- */
function CalcTab() {
  const [v, setV] = useState<Record<string, string>>(() =>
    getSetting('calc', { near: '1258', far: '1145', liter: '40', extra: '20', eff: '9' }),
  );
  const n = (k: string) => {
    const x = parseFloat(v[k]);
    return isNaN(x) ? 0 : x;
  };
  const save = Math.round((n('near') - n('far')) * n('liter'));
  const cost = n('eff') > 0 ? Math.round((n('extra') / n('eff')) * n('far')) : 0;
  const net = save - cost;
  const set = (k: string, t: string) => {
    const nv = { ...v, [k]: t };
    setV(nv);
    setSetting('calc', nv);
  };
  const F = ({ k, label }: { k: string; label: string }) => (
    <View style={{ flex: 1 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput style={s.input} keyboardType="numeric" value={v[k]} onChangeText={(t) => set(k, t)} />
    </View>
  );
  return (
    <View style={s.card}>
      <Text style={s.h2}>멀리 가도 이득일까?</Text>
      <View style={s.row2}>
        {F({ k: 'near', label: '가까운 충전소 (원/L)' })}
        {F({ k: 'far', label: '먼 최저가 충전소 (원/L)' })}
      </View>
      <View style={s.row2}>
        {F({ k: 'liter', label: '충전량 (L)' })}
        {F({ k: 'extra', label: '추가 왕복거리 (km)' })}
      </View>
      {F({ k: 'eff', label: '내 차 연비 (km/L)' })}
      <View style={[s.sum, { marginTop: 14 }]}>
        <Text style={{ fontSize: 14 }}>
          가격 차이로 아끼는 돈 {save.toLocaleString()}원 − 더 가는 연료비 {cost.toLocaleString()}원
        </Text>
        {net > 0 ? (
          <Text style={{ fontSize: 16, marginTop: 4 }}>
            → 실제 절약액 <Text style={{ color: C.green, fontWeight: '800', fontSize: 18 }}>{net.toLocaleString()}원</Text> (가는 게 이득)
          </Text>
        ) : (
          <Text style={{ fontSize: 16, marginTop: 4 }}>
            → <Text style={{ color: C.red, fontWeight: '800', fontSize: 18 }}>{Math.abs(net).toLocaleString()}원 손해</Text> (가까운 곳이 나음)
          </Text>
        )}
      </View>
      <Text style={s.how}>LPG 차는 휘발유 차보다 연비가 낮으니, 내 차의 실제 연비를 넣어야 정확해요.</Text>
    </View>
  );
}

/* ---------- 정보 ---------- */
function InfoTab({ upd }: { upd: string }) {
  const [msg, setMsg] = useState('');
  return (
    <View>
      <View style={s.card}>
        <Text style={s.h2}>앱 정보</Text>
        <Text style={s.p}>버전 v{currentVersion()} · 가격 자료 {upd} 기준</Text>
        <Text style={s.p}>가격 자료는 매일 아침 한 번 갱신돼요. 앱을 열거나 화면을 아래로 당기면 새 자료를 받아요.</Text>
        <Pressable style={s.more} onPress={async () => setMsg(await checkManually())}>
          <Text style={{ color: C.navy, fontSize: 14 }}>업데이트 확인</Text>
        </Pressable>
        {!!msg && <Text style={[s.p, { marginTop: 6 }]}>{msg}</Text>}
        <Pressable
          style={[s.go, { marginTop: 10 }]}
          onPress={() =>
            Share.share({ message: `전국 LPG 최저가 충전소 찾기 앱 (안드로이드)\n설치 파일: ${APK_URL}` }).catch(() => {})
          }
        >
          <Text style={s.goTxt}>앱 설치 링크 공유하기</Text>
        </Pressable>
      </View>
      <View style={s.card}>
        <Text style={s.h2}>알아 두세요</Text>
        <Text style={s.p}>• 자료 출처: 한국석유공사 오피넷(Opinet) 유가정보</Text>
        <Text style={s.p}>• 가격은 충전소 사정에 따라 수시로 바뀌므로 충전 전에 현장 가격을 확인하세요.</Text>
        <Text style={s.p}>• 위치는 '내 주변' 검색에만 쓰고, 휴대폰 밖으로 보내지 않아요.</Text>
        <Text style={s.p}>• 고속도로 휴게소 충전소는 고속도로에 들어가야만 이용할 수 있어요.</Text>
        <Pressable style={s.more} onPress={() => Linking.openURL('https://www.opinet.co.kr/searRgSelect.do').catch(() => {})}>
          <Text style={{ color: C.navy, fontSize: 14 }}>오피넷 홈페이지 열기</Text>
        </Pressable>
      </View>
    </View>
  );
}

/* ---------- 공통 ---------- */
function StationItem({ rank, st, price, dist }: { rank: number; st?: Station; price: number; dist?: number }) {
  if (!st) return null;
  const q = encodeURIComponent(`${st[2]} ${st[0]}`);
  return (
    <View style={s.st}>
      <View style={[s.rk, rank < 3 && { backgroundColor: C.orange }]}>
        <Text style={{ color: rank < 3 ? '#fff' : C.navy, fontWeight: '700', fontSize: 13 }}>{rank + 1}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <Text style={s.nm}>{st[0]}</Text>
          <Text style={s.pr}>{won(price)}</Text>
        </View>
        <Text style={s.sub}>
          {st[1]} · {st[2]}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 3 }}>
          {dist != null && <Text style={s.tag}>약 {dist.toFixed(1)}km</Text>}
          {isHighway(st) && <Text style={[s.tag, s.tagG]}>고속도로 진입 시에만 이용</Text>}
        </View>
        <View style={s.lk}>
          <Pressable style={[s.lkBtn, { backgroundColor: '#03c75a' }]} onPress={() => Linking.openURL(`https://map.naver.com/p/search/${q}`).catch(() => {})}>
            <Text style={{ color: '#fff', fontWeight: '600', fontSize: 12 }}>네이버지도</Text>
          </Pressable>
          <Pressable
            style={[s.lkBtn, { backgroundColor: '#fee500' }]}
            onPress={() => Linking.openURL(`https://map.kakao.com/link/to/${encodeURIComponent(st[0])},${st[3]},${st[4]}`).catch(() => {})}
          >
            <Text style={{ color: '#191919', fontWeight: '600', fontSize: 12 }}>카카오맵 길찾기</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function MapButtons({ q }: { q: string }) {
  const e = encodeURIComponent(q);
  return (
    <View style={[s.lk, { marginTop: 12 }]}>
      <Pressable style={[s.lkBtn, { backgroundColor: '#03c75a', paddingVertical: 10 }]} onPress={() => Linking.openURL(`https://map.naver.com/p/search/${e}`).catch(() => {})}>
        <Text style={{ color: '#fff', fontWeight: '600' }}>네이버지도로 주변 보기</Text>
      </Pressable>
      <Pressable style={[s.lkBtn, { backgroundColor: '#fee500', paddingVertical: 10 }]} onPress={() => Linking.openURL(`https://map.kakao.com/link/search/${e}`).catch(() => {})}>
        <Text style={{ color: '#191919', fontWeight: '600' }}>카카오맵으로 보기</Text>
      </Pressable>
    </View>
  );
}

function Select({ label, value, onPress }: { label: string; value: string; onPress: () => void }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={s.label}>{label}</Text>
      <Pressable style={s.input} onPress={onPress}>
        <Text style={{ fontSize: 16 }}>{value} ▾</Text>
      </Pressable>
    </View>
  );
}

function Picker({ visible, title, items, onPick, onClose }: { visible: boolean; title: string; items: string[]; onPick: (v: string) => void; onClose: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose} />
      <View style={s.sheet}>
        <Text style={[s.h2, { padding: 14, marginBottom: 0 }]}>{title}</Text>
        <FlatList
          data={items}
          keyExtractor={(x) => x}
          renderItem={({ item }) => (
            <Pressable
              style={s.opt}
              onPress={() => {
                onPick(item);
                onClose();
              }}
            >
              <Text style={{ fontSize: 16 }}>{item}</Text>
            </Pressable>
          )}
        />
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  header: { backgroundColor: C.navy, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 },
  h1: { color: '#fff', fontSize: 21, fontWeight: '800' },
  hsub: { color: '#fff', opacity: 0.85, fontSize: 12, marginTop: 3 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 12 },
  h2: { fontSize: 16, fontWeight: '700', marginBottom: 8, color: '#1d2228' },
  p: { fontSize: 14, color: '#1d2228', lineHeight: 21, marginBottom: 4 },
  label: { fontSize: 13, color: C.muted, marginTop: 8, marginBottom: 3 },
  input: { borderWidth: 1, borderColor: C.line, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 9, fontSize: 16, backgroundColor: '#fff', color: '#1d2228' },
  row2: { flexDirection: 'row', gap: 8 },
  sum: { marginTop: 12, padding: 12, backgroundColor: '#f1f6fc', borderRadius: 10 },
  st: { flexDirection: 'row', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  rk: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#eef1f5', alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  nm: { flex: 1, fontWeight: '700', fontSize: 15, color: '#1d2228' },
  pr: { fontWeight: '800', fontSize: 16, color: C.navy, marginLeft: 8 },
  sub: { color: C.muted, fontSize: 12, marginTop: 1 },
  tag: { fontSize: 11, paddingHorizontal: 7, paddingVertical: 1, borderRadius: 8, backgroundColor: '#e6fcf5', color: C.green, overflow: 'hidden' },
  tagG: { backgroundColor: '#f1f3f5', color: '#5c636b' },
  lk: { flexDirection: 'row', gap: 6, marginTop: 6 },
  lkBtn: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 8 },
  msg: { padding: 12, backgroundColor: '#fff4e6', color: '#d9480f', borderRadius: 8, fontSize: 13, overflow: 'hidden' },
  how: { fontSize: 12, color: C.muted, marginTop: 10, lineHeight: 18 },
  more: { marginTop: 10, borderWidth: 1, borderColor: C.line, borderRadius: 10, padding: 10, alignItems: 'center' },
  go: { backgroundColor: C.orange, borderRadius: 10, padding: 13, alignItems: 'center' },
  goTxt: { color: '#fff', fontSize: 16, fontWeight: '700' },
  chip: { flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 18, paddingVertical: 8, alignItems: 'center', backgroundColor: '#fff' },
  chipOn: { backgroundColor: C.navy, borderColor: C.navy },
  tabbar: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.line },
  tabBtn: { flex: 1, alignItems: 'center', paddingVertical: 7 },
  tabTxt: { fontSize: 12, color: C.muted, marginTop: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,.35)' },
  sheet: { maxHeight: '70%', backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingBottom: 20 },
  opt: { paddingVertical: 14, paddingHorizontal: 18, borderBottomWidth: 1, borderBottomColor: '#f1f3f5' },
});
