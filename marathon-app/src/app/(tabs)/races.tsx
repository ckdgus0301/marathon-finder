import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FilterPill, FilterSheet, pillLabel } from '@/components/FilterSheet';
import { MonthCalendar } from '@/components/MonthCalendar';
import { RaceCard } from '@/components/RaceCard';
import {
  CONTINENT_ICON,
  CONTINENTS,
  type Dist,
  DISTS,
  type Race,
  racesFor,
  REGIONS,
  type Tab,
  todayKST,
  useRaceData,
} from '@/data/races';
import { monthLabel, registrationStatus, type RegistrationStatus, STATUS_SHORT } from '@/lib/date';
import { useFavorites } from '@/lib/favorites';
import { loadFilters, saveFilters } from '@/lib/filters';
import { refreshRaces } from '@/lib/sync';
import { colors } from '@/lib/theme';

type StatusKind = RegistrationStatus['kind'];
type Sheet = 'month' | 'status' | 'dist' | 'region' | 'more' | 'sort' | null;
type Sort = 'date' | 'deadline';

// 'open' = 지금 접수할 수 있는 국내 대회만 모은 탭
type ViewTab = Tab | 'open';
const TABS: [ViewTab, string][] = [
  ['open', '접수중'],
  ['dom', '국내 대회'],
  ['ovs', '해외 대회'],
  ['past', '지난 대회'],
];
const STATUS_ITEMS: [StatusKind, string][] = [
  ['open', '접수중'],
  ['urgent', '마감임박'],
  ['before', '접수예정'],
  ['closed', '접수마감'],
];
const SORTS: [Sort, string][] = [
  ['date', '대회일 빠른 순'],
  ['deadline', '접수마감 빠른 순'],
];

const statusOf = (r: Race): StatusKind | null => (r.registration ? registrationStatus(r.registration).kind : null);

export default function RaceFinderScreen() {
  const params = useLocalSearchParams<{ region?: string; status?: string; tab?: string; t?: string; q?: string }>();
  const [initial] = useState(loadFilters);
  const [tab, setTab] = useState<ViewTab>(initial.tab);
  const [dists, setDists] = useState<Dist[]>(initial.dists);
  const [regions, setRegions] = useState<string[]>(initial.regions);
  const [continents, setContinents] = useState<string[]>(initial.continents);
  const [statuses, setStatuses] = useState<StatusKind[]>([]);
  const [month, setMonth] = useState('');
  const [timingOnly, setTimingOnly] = useState(false);
  const [hideCancelled, setHideCancelled] = useState(false);
  const [favOnly, setFavOnly] = useState(false);
  const [sort, setSort] = useState<Sort>('date');
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [view, setView] = useState<'list' | 'cal'>('list');
  const [calMonth, setCalMonth] = useState(todayKST().slice(0, 7));
  const [calDay, setCalDay] = useState('');
  const [sheet, setSheet] = useState<Sheet>(null);
  const [refreshing, setRefreshing] = useState(false);
  const favorites = useFavorites();
  const updated = useRaceData();

  // 홈 화면에서 지역·접수중 등을 눌러 들어온 경우
  useEffect(() => {
    if (!params.t) return;
    if (params.tab === 'dom' || params.tab === 'ovs' || params.tab === 'past' || params.tab === 'open') setTab(params.tab);
    if (params.region) setRegions([params.region]);
    if (params.status === 'open') setStatuses(['open', 'urgent']);
    if (params.q) {
      setQuery(params.q);
      setSearchOpen(true);
    }
    setMonth('');
    setCalDay('');
  }, [params.t, params.tab, params.region, params.status, params.q]);

  useEffect(() => {
    saveFilters({ tab: tab === 'open' ? 'dom' : tab, dists, regions, continents });
  }, [tab, dists, regions, continents]);

  const pool = useMemo(() => {
    if (tab !== 'open') return racesFor(tab);
    // 접수중·마감임박만, 마감 빠른 순
    return racesFor('dom')
      .filter((r) => !r.cancelled && ['open', 'urgent'].includes(statusOf(r) ?? ''))
      .sort((a, b) => a.registration!.end.localeCompare(b.registration!.end) || a.date.localeCompare(b.date));
  }, [tab, updated]);
  const months = useMemo(() => {
    const ms = [...new Set(pool.map((r) => r.date.slice(0, 7)))].sort();
    return tab === 'past' ? ms.reverse() : ms;
  }, [pool, tab]);
  const continentCounts = useMemo(() => {
    const c: Record<string, number> = {};
    pool.forEach((r) => r.continent && (c[r.continent] = (c[r.continent] ?? 0) + 1));
    return c;
  }, [pool]);

  // 날짜(월·일) 조건을 뺀 필터 결과 — 달력의 날짜별 개수에 사용
  const base = useMemo(() => {
    const q = query.trim().toLowerCase();
    const ovs = tab === 'ovs';
    return pool.filter((r) => {
      if (!ovs && regions.length && !regions.includes(r.region ?? '')) return false;
      if (ovs && continents.length && !continents.includes(r.continent ?? '')) return false;
      if (dists.length && !r.tags.some((t) => dists.includes(t))) return false;
      if (hideCancelled && r.cancelled) return false;
      if (timingOnly && !r.timing?.length) return false;
      if (favOnly && !favorites.has(r.id)) return false;
      if (tab === 'dom' && statuses.length) {
        const s = statusOf(r);
        if (!s || !statuses.includes(s)) return false;
      }
      if (q) {
        const hay = `${r.name} ${r.region ?? ''} ${r.city ?? ''} ${r.location ?? ''} ${r.dist}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [pool, tab, query, regions, continents, dists, hideCancelled, timingOnly, favOnly, statuses, favorites]);

  const filtered = useMemo(() => {
    let list = base;
    if (view === 'cal') list = list.filter((r) => (calDay ? r.date === calDay : r.date.startsWith(calMonth)));
    else if (month) list = list.filter((r) => r.date.startsWith(month));
    if (tab === 'dom' && sort === 'deadline') {
      const key = (r: Race) => (r.registration && statusOf(r) !== 'closed' ? r.registration.end : '9999');
      list = [...list].sort((a, b) => key(a).localeCompare(key(b)) || a.date.localeCompare(b.date));
    }
    return list;
  }, [base, view, calDay, calMonth, month, tab, sort]);

  const dayCounts = useMemo(() => {
    const c: Record<string, number> = {};
    base.forEach((r) => (c[r.date] = (c[r.date] ?? 0) + 1));
    return c;
  }, [base]);

  const sections = useMemo(() => {
    if ((tab === 'dom' && sort === 'deadline') || tab === 'open') return filtered.length ? [{ title: '', data: filtered }] : [];
    const groups = new Map<string, Race[]>();
    for (const r of filtered) {
      const key = r.date.slice(0, 7);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(r);
    }
    return [...groups].map(([key, data]) => ({ title: monthLabel(key), data }));
  }, [filtered, tab, sort]);

  const changeTab = (t: ViewTab) => {
    setTab(t);
    setMonth('');
    setCalDay('');
    setStatuses([]);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshRaces();
    setRefreshing(false);
  };

  const ovs = tab === 'ovs';
  const moreCount = Number(timingOnly) + Number(hideCancelled);
  const statusLabelOf = (v: string) => STATUS_SHORT[v as StatusKind];
  const distLabelOf = (v: string) => DISTS.find(([d]) => d === v)?.[1] ?? v;

  const header = (
    <View>
      {/* 필터 버튼들 */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
        {view === 'list' && (
          <FilterPill label={month ? monthLabel(month) : '전체 기간'} active={!!month} onPress={() => setSheet('month')} />
        )}
        {tab === 'dom' && (
          <FilterPill
            label={pillLabel('접수상태', statuses, statusLabelOf)}
            active={!!statuses.length}
            onPress={() => setSheet('status')}
          />
        )}
        <FilterPill label={pillLabel('코스', dists, distLabelOf)} active={!!dists.length} onPress={() => setSheet('dist')} />
        <FilterPill
          label={ovs ? pillLabel('대륙', continents) : pillLabel('지역', regions)}
          active={ovs ? !!continents.length : !!regions.length}
          onPress={() => setSheet('region')}
        />
        {!ovs && (
          <FilterPill
            label={moreCount ? `상세 ${moreCount}` : '상세'}
            active={!!moreCount}
            icon="options-outline"
            onPress={() => setSheet('more')}
          />
        )}
      </ScrollView>

      {/* 정렬 · 목록/달력 */}
      <View style={styles.bar}>
        {tab === 'dom' ? (
          <Pressable style={styles.sort} onPress={() => setSheet('sort')}>
            <Text style={styles.sortText}>{SORTS.find(([s]) => s === sort)?.[1]}</Text>
            <Ionicons name="chevron-down" size={16} color={colors.textSub} />
          </Pressable>
        ) : (
          <Text style={styles.sortText}>
            {tab === 'past' ? '최근 대회 순' : tab === 'open' ? `접수 마감 빠른 순 · ${filtered.length}개` : '대회일 빠른 순'}
          </Text>
        )}
        <View style={styles.seg}>
          {(
            [
              ['list', '목록', 'list'],
              ['cal', '달력', 'calendar-outline'],
            ] as const
          ).map(([v, l, icon]) => (
            <Pressable key={v} style={[styles.segBtn, view === v && styles.segOn]} onPress={() => setView(v)}>
              <Ionicons name={icon} size={16} color={view === v ? colors.text : colors.textMuted} />
              <Text style={[styles.segText, view === v && styles.segTextOn]}>{l}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {view === 'cal' && (
        <View style={styles.cal}>
          <MonthCalendar
            month={calMonth}
            counts={dayCounts}
            selectedDay={calDay}
            today={todayKST()}
            onMonth={(m) => {
              setCalMonth(m);
              setCalDay('');
            }}
            onDay={setCalDay}
          />
        </View>
      )}

      <Text style={styles.count}>
        {view === 'cal' ? (calDay ? `${Number(calDay.slice(8))}일 ` : `${Number(calMonth.slice(5))}월 `) : ''}
        대회 <Text style={styles.countNum}>{filtered.length}</Text>개
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* 제목 줄 */}
      <View style={styles.top}>
        <View style={styles.topSide} />
        <Text style={styles.topTitle}>대회 찾기</Text>
        <View style={[styles.topSide, styles.topRight]}>
          <Pressable onPress={() => setSearchOpen((v) => !v)} hitSlop={8}>
            <Ionicons name={searchOpen ? 'close' : 'search'} size={24} color={colors.text} />
          </Pressable>
          <Pressable onPress={() => setFavOnly((v) => !v)} hitSlop={8}>
            <Ionicons name={favOnly ? 'heart' : 'heart-outline'} size={24} color={favOnly ? colors.heart : colors.text} />
          </Pressable>
        </View>
      </View>
      {searchOpen && (
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            autoFocus
            style={styles.search}
            placeholder={ovs ? '대회명·도시 (예: 도쿄, 보스턴)' : '대회명·지역·장소 (예: 춘천, 손기정)'}
            placeholderTextColor={colors.textMuted}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
          />
          {!!query && (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </Pressable>
          )}
        </View>
      )}
      {favOnly && <Text style={styles.favNote}>♥ 관심 대회만 보는 중 ({favorites.size}개)</Text>}

      {/* 국내 / 해외 / 지난 대회 */}
      <View style={styles.tabs}>
        {TABS.map(([t, l]) => (
          <Pressable key={t} style={styles.tab} onPress={() => changeTab(t)}>
            <Text style={[styles.tabText, tab === t && styles.tabTextOn]}>{l}</Text>
            <View style={[styles.tabLine, tab === t && styles.tabLineOn]} />
          </Pressable>
        ))}
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(r) => r.id}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <RaceCard race={item} favorite={favorites.has(item.id)} />
          </View>
        )}
        renderSectionHeader={({ section }) =>
          section.title && view === 'list' ? <Text style={styles.section}>{section.title}</Text> : null
        }
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="search-outline" size={36} color={colors.textMuted} />
            <Text style={styles.emptyText}>조건에 맞는 대회가 없어요.{'\n'}필터를 줄여 보세요.</Text>
          </View>
        }
        ListFooterComponent={
          <Text style={styles.footer}>
            최종 갱신 {updated} · 아래로 당기면 새로고침{'\n'}일정·접수·참가비는 바뀔 수 있으니 참가 전 공식
            홈페이지에서 꼭 확인하세요.
          </Text>
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} colors={[colors.brand]} />
        }
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={8}
      />

      {/* 선택 창들 */}
      <FilterSheet
        visible={sheet === 'month'}
        title="기간"
        multi={false}
        options={months.map((m) => [m, monthLabel(m)])}
        selected={month ? [month] : []}
        onClose={() => setSheet(null)}
        onApply={(s) => {
          setMonth(s[0] ?? '');
          setSheet(null);
        }}
      />
      <FilterSheet
        visible={sheet === 'status'}
        title="접수상태"
        options={STATUS_ITEMS}
        selected={statuses}
        onClose={() => setSheet(null)}
        onApply={(s) => {
          setStatuses(s as StatusKind[]);
          setSheet(null);
        }}
      />
      <FilterSheet
        visible={sheet === 'dist'}
        title="코스"
        options={DISTS}
        selected={dists}
        onClose={() => setSheet(null)}
        onApply={(s) => {
          setDists(s as Dist[]);
          setSheet(null);
        }}
      />
      <FilterSheet
        visible={sheet === 'region'}
        title={ovs ? '대륙' : '지역'}
        options={
          ovs
            ? CONTINENTS.filter((c) => continentCounts[c]).map((c) => [c, `${CONTINENT_ICON[c]} ${c} ${continentCounts[c]}`])
            : REGIONS.map((r) => [r, r])
        }
        selected={ovs ? continents : regions}
        onClose={() => setSheet(null)}
        onApply={(s) => {
          if (ovs) setContinents(s);
          else setRegions(s);
          setSheet(null);
        }}
      />
      <FilterSheet
        visible={sheet === 'more'}
        title="상세 조건"
        toggles={[
          { key: 'timing', label: '계측사 확인 대회만 (기록 조회 가능)', value: timingOnly },
          { key: 'cancel', label: '취소된 대회 숨기기', value: hideCancelled },
        ]}
        onClose={() => setSheet(null)}
        onApply={(_, t) => {
          setTimingOnly(!!t.timing);
          setHideCancelled(!!t.cancel);
          setSheet(null);
        }}
      />
      <FilterSheet
        visible={sheet === 'sort'}
        title="정렬"
        multi={false}
        options={SORTS}
        selected={[sort]}
        onClose={() => setSheet(null)}
        onApply={(s) => {
          setSort((s[0] as Sort) ?? 'date');
          setSheet(null);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.card,
  },
  topTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  topSide: { width: 70 },
  topRight: { flexDirection: 'row', justifyContent: 'flex-end', gap: 16 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.chip,
  },
  search: { flex: 1, minWidth: 0, fontSize: 15, color: colors.text },
  favNote: {
    backgroundColor: colors.card,
    paddingHorizontal: 20,
    paddingBottom: 6,
    fontSize: 13,
    fontWeight: '600',
    color: colors.heart,
  },
  tabs: { flexDirection: 'row', backgroundColor: colors.card },
  tab: { flex: 1, alignItems: 'center', paddingTop: 10 },
  tabText: { fontSize: 16, fontWeight: '600', color: colors.textMuted, paddingBottom: 10 },
  tabTextOn: { color: colors.text, fontWeight: '800' },
  tabLine: { height: 3, alignSelf: 'stretch', backgroundColor: 'transparent' },
  tabLineOn: { backgroundColor: colors.brand },
  list: { paddingBottom: 30 },
  pills: { gap: 8, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  sort: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sortText: { fontSize: 14, color: colors.textSub },
  seg: { flexDirection: 'row', backgroundColor: colors.chip, borderRadius: 12, padding: 3 },
  segBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 9 },
  segOn: { backgroundColor: colors.card },
  segText: { fontSize: 14, color: colors.textMuted },
  segTextOn: { color: colors.text, fontWeight: '700' },
  cal: { paddingHorizontal: 16, paddingTop: 12 },
  count: { fontSize: 14, color: colors.textSub, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 2 },
  countNum: { color: colors.brand, fontWeight: '800' },
  section: { fontSize: 18, fontWeight: '800', color: colors.text, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 2 },
  item: { paddingHorizontal: 16, paddingTop: 12 },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 60 },
  emptyText: { fontSize: 15, color: colors.textMuted, textAlign: 'center', lineHeight: 22 },
  footer: { fontSize: 12, color: colors.textMuted, lineHeight: 18, paddingHorizontal: 20, paddingTop: 24 },
});
