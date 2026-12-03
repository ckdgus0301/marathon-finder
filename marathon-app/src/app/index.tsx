import { useEffect, useMemo, useState } from 'react';
import {
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  SectionList,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Chip } from '@/components/Chip';
import { RaceCard } from '@/components/RaceCard';
import {
  CONTINENT_ICON,
  CONTINENTS,
  type Dist,
  DISTS,
  type Race,
  racesFor,
  RECORD_SITES,
  REGIONS,
  getSources,
  type Tab,
  todayKST,
  useRaceData,
} from '@/data/races';
import { refreshRaces } from '@/lib/sync';
import { monthLabel } from '@/lib/date';
import { useFavorites } from '@/lib/favorites';
import { loadFilters, saveFilters } from '@/lib/filters';
import { registrationStatus } from '@/lib/date';
import { colors } from '@/lib/theme';

// [탭, 제목, 작은 설명] — 좁은 화면에서도 잘리지 않게 두 줄로 표시
const TABS: [Tab, string, string][] = [
  ['dom', '🇰🇷 국내', '예정 대회'],
  ['ovs', '✈️ 해외', '1만명 이상'],
  ['past', '🗂 지난 대회', `${todayKST().slice(0, 4)}년`],
];

function toggle<T>(list: T[], v: T): T[] {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

function ChipRow({
  items,
  selected,
  onChange,
  scroll = true,
}: {
  items: [string, string][];
  selected: string[];
  onChange: (next: string[]) => void;
  scroll?: boolean;
}) {
  const chips = (
    <View style={[styles.chipRow, !scroll && styles.wrap]}>
      <Chip label="전체" active={!selected.length} onPress={() => onChange([])} />
      {items.map(([v, l]) => (
        <Chip key={v} label={l} active={selected.includes(v)} onPress={() => onChange(toggle(selected, v))} />
      ))}
    </View>
  );
  return scroll ? (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      {chips}
    </ScrollView>
  ) : (
    chips
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable style={styles.toggle} onPress={() => onChange(!value)}>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.brand, false: colors.border }}
        thumbColor="#fff"
        style={styles.switch}
      />
      <Text style={styles.toggleText}>{label}</Text>
    </Pressable>
  );
}

export default function RaceListScreen() {
  const [initial] = useState(loadFilters);
  const [tab, setTab] = useState<Tab>(initial.tab);
  const [dists, setDists] = useState<Dist[]>(initial.dists);
  const [regions, setRegions] = useState<string[]>(initial.regions);
  const [continents, setContinents] = useState<string[]>(initial.continents);
  const [query, setQuery] = useState('');
  const [month, setMonth] = useState('');
  const [timingOnly, setTimingOnly] = useState(false);
  const [hideCancelled, setHideCancelled] = useState(false);
  const [openOnly, setOpenOnly] = useState(false);
  const [favOnly, setFavOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const favorites = useFavorites();
  const updated = useRaceData();
  const [refreshing, setRefreshing] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');
  const onRefresh = async () => {
    setRefreshing(true);
    const r = await refreshRaces();
    setRefreshing(false);
    setSyncMsg(r === 'updated' ? '최신 일정으로 바꿨어요' : r === 'same' ? '이미 최신이에요' : '인터넷 연결을 확인해 주세요');
  };

  useEffect(() => {
    saveFilters({ tab, dists, regions, continents });
  }, [tab, dists, regions, continents]);

  const pool = useMemo(() => racesFor(tab), [tab, updated]);
  const months = useMemo(() => {
    const ms = [...new Set(pool.map((r) => r.date.slice(0, 7)))].sort();
    return tab === 'past' ? ms.reverse() : ms;
  }, [pool, tab]);
  const continentCounts = useMemo(() => {
    const c: Record<string, number> = {};
    pool.forEach((r) => r.continent && (c[r.continent] = (c[r.continent] ?? 0) + 1));
    return c;
  }, [pool]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const ovs = tab === 'ovs';
    return pool.filter((r) => {
      if (month && !r.date.startsWith(month)) return false;
      if (!ovs && regions.length && !regions.includes(r.region ?? '')) return false;
      if (ovs && continents.length && !continents.includes(r.continent ?? '')) return false;
      if (dists.length && !r.tags.some((t) => dists.includes(t))) return false;
      if (!ovs && hideCancelled && r.cancelled) return false;
      if (!ovs && timingOnly && !r.timing?.length) return false;
      if (favOnly && !favorites.has(r.id)) return false;
      if (tab === 'dom' && openOnly) {
        if (!r.registration) return false;
        const s = registrationStatus(r.registration).kind;
        if (s !== 'open' && s !== 'urgent') return false;
      }
      if (q) {
        const hay = `${r.name} ${r.region ?? ''} ${r.city ?? ''} ${r.location ?? ''} ${r.dist}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [pool, tab, query, month, regions, continents, dists, hideCancelled, timingOnly, favOnly, openOnly, favorites]);

  const sections = useMemo(() => {
    const groups = new Map<string, Race[]>();
    let list = filtered;
    if (tab === 'ovs') {
      list = [...filtered].sort(
        (a, b) =>
          CONTINENTS.indexOf(a.continent ?? '기타') - CONTINENTS.indexOf(b.continent ?? '기타') ||
          a.date.localeCompare(b.date),
      );
    }
    for (const r of list) {
      const key = tab === 'ovs' ? (r.continent ?? '기타') : r.date.slice(0, 7);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(r);
    }
    return [...groups].map(([key, data]) => ({
      title: tab === 'ovs' ? `${CONTINENT_ICON[key] ?? '🌐'} ${key}` : monthLabel(key),
      data,
    }));
  }, [filtered, tab]);

  const changeTab = (t: Tab) => {
    setTab(t);
    setMonth('');
  };

  const countLabel = { dom: '국내 예정', ovs: '해외 1만명+ 예정', past: `${todayKST().slice(0, 4)}년 지난` }[tab];

  const header = (
    <View style={styles.header}>
      <Text style={styles.upd}>최종 갱신: {updated}{syncMsg ? ` · ${syncMsg}` : ''} · 아래로 당겨 새로고침</Text>

      <View style={styles.tabs}>
        {TABS.map(([t, l, sub]) => (
          <Pressable key={t} style={[styles.tab, tab === t && styles.tabOn]} onPress={() => changeTab(t)}>
            <Text style={[styles.tabText, tab === t && styles.tabTextOn]} numberOfLines={1}>
              {l}
            </Text>
            <Text style={[styles.tabSub, tab === t && styles.tabTextOn]} numberOfLines={1}>
              {sub}
            </Text>
          </Pressable>
        ))}
      </View>

      <TextInput
        style={styles.search}
        placeholder={tab === 'ovs' ? '대회명·도시 검색 (예: 도쿄, 보스턴)' : '대회명·지역·장소 검색 (예: 춘천, 손기정)'}
        placeholderTextColor={colors.textMuted}
        value={query}
        onChangeText={setQuery}
        clearButtonMode="while-editing"
        returnKeyType="search"
      />

      <Pressable onPress={() => setShowFilters((v) => !v)}>
        <Text style={styles.filterToggle}>{showFilters ? '필터 접기 ▲' : '필터 펼치기 ▼'}</Text>
      </Pressable>

      {showFilters && (
        <>
          <Text style={styles.lab}>종목 (여러 개 선택 가능)</Text>
          <ChipRow items={DISTS} selected={dists} onChange={(v) => setDists(v as Dist[])} />

          {tab === 'ovs' ? (
            <>
              <Text style={styles.lab}>대륙 (여러 개 선택 가능)</Text>
              <ChipRow
                items={CONTINENTS.filter((c) => continentCounts[c]).map((c) => [
                  c,
                  `${CONTINENT_ICON[c]} ${c} ${continentCounts[c]}`,
                ])}
                selected={continents}
                onChange={setContinents}
              />
            </>
          ) : (
            <>
              <Text style={styles.lab}>지역 (여러 개 선택 가능)</Text>
              <ChipRow items={REGIONS.map((r) => [r, r])} selected={regions} onChange={setRegions} />
            </>
          )}

          <Text style={styles.lab}>기간</Text>
          <ChipRow
            items={months.map((m) => [m, monthLabel(m)])}
            selected={month ? [month] : []}
            onChange={(v) => setMonth(v.length ? v[v.length - 1] : '')}
          />

          <View style={styles.toggles}>
            {tab === 'dom' && <Toggle label="접수중인 대회만" value={openOnly} onChange={setOpenOnly} />}
            {tab !== 'ovs' && <Toggle label="계측사 확인 대회만" value={timingOnly} onChange={setTimingOnly} />}
            {tab !== 'ovs' && <Toggle label="취소 대회 숨기기" value={hideCancelled} onChange={setHideCancelled} />}
            <Toggle label={`★ 즐겨찾기만 (${favorites.size})`} value={favOnly} onChange={setFavOnly} />
          </View>
        </>
      )}

      {tab !== 'ovs' ? (
        <View style={styles.rec}>
          <Text style={styles.recTitle}>
            ⏱ 내 기록 조회 <Text style={styles.recSub}>대회가 끝나면 계측사 사이트에서 확인하세요</Text>
          </Text>
          <View style={styles.recRow}>
            {RECORD_SITES.map((s) => (
              <Pressable key={s.name} style={styles.recBtn} onPress={() => Linking.openURL(s.url)}>
                <Text style={styles.recBtnText}>{s.name}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : (
        <Text style={styles.info}>
          ✈️ 최근 대회 기준 참가자(또는 완주자·정원) 1만 명 이상인 해외 대형 마라톤만 모았어요. 대부분 추첨·조기
          마감이라 접수 시기를 미리 확인하세요.
        </Text>
      )}
      {tab === 'past' && (
        <Text style={styles.info}>🗂 올해 이미 끝난 국내 대회예요. 최근 대회가 위에 나옵니다.</Text>
      )}

      <Text style={styles.count}>
        {countLabel} 대회 {filtered.length}개
      </Text>
    </View>
  );

  return (
    <SectionList
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} colors={[colors.brand]} />}
      sections={sections}
      keyExtractor={(r) => r.id}
      renderItem={({ item }) => (
        <View style={styles.item}>
          <RaceCard race={item} favorite={favorites.has(item.id)} />
        </View>
      )}
      renderSectionHeader={({ section }) => (
        <Text style={styles.section}>
          {section.title} <Text style={styles.sectionCount}>{section.data.length}개</Text>
        </Text>
      )}
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={header}
      ListEmptyComponent={
        <Text style={styles.empty}>
          조건에 맞는 대회가 없어요.{'\n'}종목이나 지역 선택을 줄여 보세요.
        </Text>
      }
      ListFooterComponent={
        <Text style={styles.footer}>
          일정은 여러 일정 사이트를 모아 같은 대회는 하나로 합친 것입니다. 일정·종목·접수·참가비는 바뀔 수 있으니
          참가 전 반드시 주최 측 공식 홈페이지에서 확인하세요.{'\n'}자료 출처:{' '}
          {getSources().map((s) => s.name).join(' · ')}
        </Text>
      }
      contentContainerStyle={styles.list}
      keyboardShouldPersistTaps="handled"
      initialNumToRender={12}
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 14, paddingBottom: 40 },
  header: { gap: 8, paddingTop: 10 },
  upd: { fontSize: 12, color: colors.textSub },
  tabs: { flexDirection: 'row', gap: 4, backgroundColor: colors.chip, padding: 4, borderRadius: 12 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  tabOn: { backgroundColor: colors.card, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 3, elevation: 1 },
  tabText: { fontSize: 13, fontWeight: '600', color: colors.textSub },
  tabTextOn: { color: colors.brand },
  tabSub: { fontSize: 11, color: colors.textMuted, marginTop: 1 },
  search: {
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: colors.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    fontSize: 15,
    color: colors.text,
  },
  filterToggle: { fontSize: 13, color: colors.brand, fontWeight: '600', textAlign: 'right' },
  lab: { fontSize: 12, color: colors.textSub, marginTop: 2 },
  chipRow: { flexDirection: 'row', gap: 6 },
  wrap: { flexWrap: 'wrap' },
  toggles: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  switch: { transform: [{ scale: 0.8 }] },
  toggleText: { fontSize: 13, color: colors.textSub },
  rec: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    marginTop: 4,
  },
  recTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  recSub: { fontSize: 12, fontWeight: '400', color: colors.textSub },
  recRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  recBtn: { backgroundColor: colors.chip, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  recBtnText: { fontSize: 13, color: colors.text },
  info: {
    fontSize: 13,
    color: colors.textSub,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    borderRadius: 12,
    padding: 11,
  },
  count: { fontSize: 13, color: colors.textSub, marginTop: 2 },
  section: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 16, marginBottom: 8 },
  sectionCount: { fontSize: 13, fontWeight: '500', color: colors.textSub },
  item: { marginBottom: 8 },
  empty: { textAlign: 'center', color: colors.textSub, paddingVertical: 40, lineHeight: 22 },
  footer: { fontSize: 12, color: colors.textSub, marginTop: 20, lineHeight: 18 },
});
