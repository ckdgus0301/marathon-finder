import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { distChips, RaceCard } from '@/components/RaceCard';
import { type Race, racesFor, RECORD_SITES, REGIONS, todayKST, useRaceData } from '@/data/races';
import { daysUntil, registrationStatus, shortDate } from '@/lib/date';
import { useFavorites } from '@/lib/favorites';
import { useHomeFeed } from '@/lib/homeFeed';
import { planStore, SESSION_COLOR, SESSION_LABEL, toggleDone } from '@/lib/plan';
import { usePlanView } from '@/lib/planView';
import { isReopened, reopenStore } from '@/lib/raceAlerts';
import { raceDayTarget } from '@/lib/raceDay';
import { recordStore } from '@/lib/records';
import { RaceDayPanel } from '@/components/RaceDayPanel';
import { useRaceWeather } from '@/lib/weather';
import { refreshRaces } from '@/lib/sync';
import { timeAgo, useVideos } from '@/lib/videos';
import { YOUTUBERS } from '@/data/youtubers';
import { Image } from 'react-native';
import { colors, shadow } from '@/lib/theme';

const goRaces = (params: Record<string, string>) =>
  router.navigate({ pathname: '/races', params: { ...params, t: String(Date.now()) } });
const goMy = (seg: 'fav' | 'plan' | 'rec') =>
  router.navigate({ pathname: '/my', params: { seg, t: String(Date.now()) } });

type IconName = keyof typeof Ionicons.glyphMap;
const FEATURES: { title: string; desc: string; icon: IconName; color: string; bg: string; go: () => void }[] = [
  { title: '대회 찾기', desc: '날짜·지역·코스별로\n전국 대회 찾기', icon: 'search', color: '#2F7BF5', bg: '#EAF2FF', go: () => goRaces({}) },
  { title: '러닝화 보기', desc: '카본화부터 데일리화까지\n용도별 정리', icon: 'footsteps', color: '#D9822B', bg: '#FFF4E6', go: () => router.push('/shoes') },
  { title: '기록 계산', desc: '페이스·기록 예측·\n심박 존 계산', icon: 'stopwatch', color: '#7048E8', bg: '#F1EDFF', go: () => router.push('/calc') },
  { title: '훈련 계획', desc: '대회일까지\n주별 훈련표 만들기', icon: 'barbell', color: '#12B886', bg: '#E6FCF5', go: () => goMy('plan') },
];

function SectionHead({ title, sub, onMore }: { title: string; sub?: string; onMore?: () => void }) {
  return (
    <Pressable style={styles.secHead} onPress={onMore} disabled={!onMore}>
      <View style={{ flex: 1 }}>
        <Text style={styles.secTitle}>{title}</Text>
        {sub && <Text style={styles.secSub}>{sub}</Text>}
      </View>
      {onMore && <Ionicons name="chevron-forward" size={24} color={colors.textSub} />}
    </Pressable>
  );
}

/** 관심 대회 D-day 카드 */
/** 오늘(또는 다음) 훈련 카드 */
function TodayTraining() {
  const view = usePlanView();
  const today = todayKST();
  const next = view?.weeks.flatMap((w) => w.sessions).find((x) => x.date >= today);
  const done = view?.done ?? [];
  if (!view) {
    return (
      <Pressable style={[styles.card, styles.train]} onPress={() => goMy('plan')}>
        <View style={[styles.trainIcon, { backgroundColor: '#E6FCF5' }]}>
          <Ionicons name="barbell" size={22} color="#12B886" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.trainTitle}>대회까지 훈련 계획 세우기</Text>
          <Text style={styles.trainSub}>목표 대회를 고르면 주별 훈련표를 만들어 드려요</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
      </Pressable>
    );
  }
  if (!next) return null;
  const isToday = next.date === todayKST();
  const isDone = done.includes(next.id);
  return (
    <Pressable style={[styles.card, styles.train]} onPress={() => goMy('plan')}>
      <View style={[styles.trainIcon, { backgroundColor: `${SESSION_COLOR[next.type]}1A` }]}>
        <Ionicons name={next.type === 'race' ? 'flag' : 'walk'} size={22} color={SESSION_COLOR[next.type]} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.trainLabel}>{isToday ? '오늘의 훈련' : `다음 훈련 · ${shortDate(next.date)}`}</Text>
        <Text style={[styles.trainTitle, isDone && { textDecorationLine: 'line-through', color: colors.textMuted }]}>
          {SESSION_LABEL[next.type]} {next.km}km
        </Text>
        <Text style={styles.trainSub} numberOfLines={2}>
          {next.desc}
        </Text>
      </View>
      {isToday && next.type !== 'race' && (
        <Pressable onPress={() => toggleDone(next.id)} hitSlop={10}>
          <Ionicons name={isDone ? 'checkmark-circle' : 'ellipse-outline'} size={30} color={isDone ? colors.brand : '#C5CAD1'} />
        </Pressable>
      )}
    </Pressable>
  );
}

function FavWeather({ race }: { race: Race }) {
  const { data } = useRaceWeather(race);
  if (!data) return null;
  return (
    <View style={styles.favWeather}>
      <Ionicons name={data.icon as keyof typeof Ionicons.glyphMap} size={16} color={colors.brand} />
      <Text style={styles.favWeatherText} numberOfLines={1}>
        대회날 {data.text} {data.tMin}~{data.tMax}° · 강수 {data.rain}%
      </Text>
    </View>
  );
}

function NextFavorite({ race }: { race?: Race }) {
  if (!race) {
    return (
      <View style={[styles.card, styles.favEmpty]}>
        <Ionicons name="heart-circle" size={44} color={colors.brand} />
        <Text style={styles.favEmptyTitle}>관심 대회를 저장해 보세요</Text>
        <Text style={styles.favEmptySub}>대회 카드의 ♡를 누르면 여기에 D-day가 보여요</Text>
        <Pressable style={styles.mainBtn} onPress={() => goRaces({ tab: 'dom' })}>
          <Text style={styles.mainBtnText}>대회 둘러보기</Text>
          <Ionicons name="chevron-forward" size={18} color="#fff" />
        </Pressable>
      </View>
    );
  }
  const n = daysUntil(race.date);
  return (
    <Link href={{ pathname: '/race/[id]', params: { id: race.id } }} asChild>
      <Pressable style={StyleSheet.flatten([styles.card, styles.fav])}>
        <View style={{ flex: 1, gap: 5 }}>
          <Text style={styles.favLabel}>{shortDate(race.date)}</Text>
          <Text style={styles.favName} numberOfLines={2}>
            {race.name}
          </Text>
          <Text style={styles.favMeta} numberOfLines={1}>
            {race.location ?? race.city ?? race.region} · {distChips(race).join(' · ')}
          </Text>
          <FavWeather race={race} />
        </View>
        <Text style={styles.favDd}>{n === 0 ? '오늘' : `D-${n}`}</Text>
      </Pressable>
    </Link>
  );
}

export default function HomeScreen() {
  const updated = useRaceData();
  const favorites = useFavorites();
  const { width } = useWindowDimensions();
  const [refreshing, setRefreshing] = useState(false);
  const [q, setQ] = useState('');
  const feed = useHomeFeed();
  const { videos } = useVideos();
  const latest = videos.filter((v) => !v.short).slice(0, 6);
  const today = todayKST();
  const plan = planStore.use();
  const records = recordStore.use();
  const reopened = reopenStore.use();

  // 대회 전날·당일: 홈 맨 위를 대회 당일 모드로 바꾼다
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const raceDay = useMemo(() => raceDayTarget(favorites, plan), [favorites, plan, updated, today]);

  // 연말·연초: 올해(1월이면 지난해) 러닝 결산 안내
  const month = Number(today.slice(5, 7));
  const recapYear = month === 12 ? today.slice(0, 4) : month === 1 ? String(Number(today.slice(0, 4)) - 1) : null;
  const recapCount = recapYear ? records.filter((r) => r.date.startsWith(recapYear)).length : 0;

  const dom = useMemo(() => racesFor('dom').filter((r) => !r.cancelled), [updated]);
  const reopenRaces = useMemo(
    () => dom.filter((r) => favorites.has(r.id) && isReopened(r, reopened[r.id])),
    [dom, favorites, reopened],
  );
  const allUpcoming = useMemo(() => [...dom, ...racesFor('ovs')], [dom]);

  const nextFav = useMemo(
    () => allUpcoming.filter((r) => favorites.has(r.id)).sort((a, b) => a.date.localeCompare(b.date))[0],
    [allUpcoming, favorites],
  );

  // 신청 가능한 대회: 접수중(마감 빠른 순) → 접수예정(시작 빠른 순)
  const openRaces = useMemo(() => {
    const rank = (r: Race) => {
      const s = registrationStatus(r.registration!);
      return s.kind === 'urgent' || s.kind === 'open' ? `0${r.registration!.end}` : `1${r.registration!.start}`;
    };
    return dom
      .filter((r) => r.registration && registrationStatus(r.registration).kind !== 'closed')
      .sort((a, b) => rank(a).localeCompare(rank(b)))
      .slice(0, 12);
  }, [dom]);
  const pages = useMemo(() => {
    const p: Race[][] = [];
    for (let i = 0; i < openRaces.length; i += 3) p.push(openRaces.slice(i, i + 3));
    return p;
  }, [openRaces]);

  // 이번 주말(다가오는 토·일)
  const weekend = useMemo(() => {
    const d = new Date(`${today}T00:00:00`);
    const toSat = (6 - d.getDay() + 7) % 7;
    const sat = new Date(d.getTime() + toSat * 86400e3);
    const days = [sat, new Date(sat.getTime() + 86400e3)].map(
      (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`,
    );
    if (d.getDay() === 0) days.unshift(today);
    return dom.filter((r) => days.includes(r.date));
  }, [dom, today]);

  const regionCounts = useMemo(() => {
    const c: Record<string, number> = {};
    dom.forEach((r) => r.region && (c[r.region] = (c[r.region] ?? 0) + 1));
    return c;
  }, [dom]);

  const pageW = width - 32 - 24;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.top}>
        <Text style={styles.logo}>
          <Text style={{ color: colors.brand }}>42</Text>.195
        </Text>
        <Pressable onPress={() => goMy('fav')} hitSlop={10}>
          <Ionicons name="heart-outline" size={25} color={colors.text} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await refreshRaces();
              setRefreshing(false);
            }}
            tintColor={colors.brand}
            colors={[colors.brand]}
          />
        }
      >
        {raceDay && <RaceDayPanel target={raceDay} />}

        {reopenRaces.map((r) => (
          <Pressable
            key={r.id}
            style={[styles.card, styles.alertRow]}
            onPress={() => router.push({ pathname: '/race/[id]', params: { id: r.id } })}
          >
            <Ionicons name="notifications" size={22} color={colors.heart} />
            <View style={{ flex: 1 }}>
              <Text style={styles.noticeTitle}>추가 접수가 열렸어요</Text>
              <Text style={styles.noticeSub} numberOfLines={1}>
                {r.name} · ~{shortDate(r.registration!.end)}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
        ))}

        {!raceDay && !!recapYear && recapCount > 0 && (
          <Pressable
            style={[styles.card, styles.alertRow]}
            onPress={() => router.push({ pathname: '/year-review', params: { year: recapYear } })}
          >
            <Ionicons name="trophy" size={22} color="#F59F00" />
            <View style={{ flex: 1 }}>
              <Text style={styles.noticeTitle}>{recapYear} 러닝 결산이 준비됐어요</Text>
              <Text style={styles.noticeSub}>완주 {recapCount}회 · 기록과 완주 지도를 카드로 공유해 보세요</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
        )}

        {!raceDay && (
        <View style={styles.hero}>
          <View style={styles.heroBadge}>
            <Ionicons name="flag" size={13} color={colors.brand} />
            <Text style={styles.heroBadgeText}>전국 마라톤 정보를 한 곳에서</Text>
          </View>
          <Text style={styles.heroTitle}>
            다음 대회를{'\n'}
            <Text style={{ color: colors.brand }}>가장 빠르게</Text> 찾아보세요
          </Text>
          <Text style={styles.heroSub}>대회 일정부터 러닝화, 기록 계산까지 러닝에 필요한 정보를 모았어요.</Text>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={20} color={colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="대회명·지역을 검색해 보세요"
              placeholderTextColor={colors.textMuted}
              value={q}
              onChangeText={setQ}
              returnKeyType="search"
              onSubmitEditing={() => goRaces({ q })}
            />
            <Pressable style={styles.searchBtn} onPress={() => goRaces({ q })}>
              <Text style={styles.searchBtnText}>검색</Text>
            </Pressable>
          </View>
          <Text style={styles.updated}>대회 일정 매일 아침 자동 갱신 · 최종 {updated.slice(5)}</Text>
        </View>
        )}

        <View style={styles.features}>
          {FEATURES.map((x) => (
            <Pressable key={x.title} style={({ pressed }) => [styles.feature, pressed && { opacity: 0.8 }]} onPress={x.go}>
              <View style={[styles.featureIcon, { backgroundColor: x.bg }]}>
                <Ionicons name={x.icon} size={22} color={x.color} />
              </View>
              <Text style={styles.featureTitle}>{x.title}</Text>
              <Text style={styles.featureDesc}>{x.desc}</Text>
            </Pressable>
          ))}
        </View>

        {feed?.headline && (
          <>
            <SectionHead title="이번 주 러닝 이야기" sub={`${feed.updated.slice(5).replace('-', '.')} 업데이트`} />
            <View style={styles.pad}>
              <View style={[styles.card, styles.headline]}>
                <Text style={styles.headlineTitle}>{feed.headline.title}</Text>
                <Text style={styles.headlineBody}>{feed.headline.body}</Text>
              </View>
            </View>
          </>
        )}
        {!!feed?.trends.length && (
          <View style={[styles.pad, { gap: 10, marginTop: 10 }]}>
            {feed.trends.slice(0, 5).map((t) => (
              <Pressable
                key={t.title}
                style={({ pressed }) => [styles.card, styles.trend, pressed && { opacity: 0.85 }]}
                onPress={() => t.url && Linking.openURL(t.url)}
              >
                <View style={styles.trendTop}>
                  <Text style={styles.trendTag}>{t.tag}</Text>
                  {t.source && <Text style={styles.trendSrc}>{t.source}</Text>}
                </View>
                <Text style={styles.trendTitle}>{t.title}</Text>
                <Text style={styles.trendSum} numberOfLines={3}>
                  {t.summary}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        {!!latest.length && (
          <>
            <SectionHead title="새로 올라온 러닝 영상" sub="알림 받는 유튜버의 최신 영상" onMore={() => router.navigate('/videos')} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mini}>
              {latest.map((v) => (
                <Pressable
                  key={v.id}
                  style={({ pressed }) => [styles.card, styles.vCard, pressed && { opacity: 0.85 }]}
                  onPress={() => Linking.openURL(`https://www.youtube.com/watch?v=${v.id}`)}
                >
                  <Image source={{ uri: v.thumb }} style={styles.vThumb} />
                  <View style={{ padding: 12, gap: 4 }}>
                    <Text style={styles.vTitle} numberOfLines={2}>
                      {v.title}
                    </Text>
                    <Text style={styles.vMeta} numberOfLines={1}>
                      {YOUTUBERS.find((y) => y.id === v.channelId)?.name} · {timeAgo(v.published)}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </>
        )}

        <SectionHead title="나의 훈련" sub="목표 대회까지 차근차근" onMore={() => goMy('plan')} />
        <View style={styles.pad}>
          <TodayTraining />
        </View>

        <SectionHead title="내 관심 대회" sub="다음 대회까지 남은 날짜는?" onMore={() => goMy('fav')} />
        <View style={styles.pad}>
          <NextFavorite race={nextFav} />
        </View>

        <SectionHead
          title="다가오는 마라톤 일정"
          sub="지금 신청할 수 있는 국내 대회"
          onMore={() => goRaces({ tab: 'open' })}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={pageW + 12}
          decelerationRate="fast"
          contentContainerStyle={styles.pages}
        >
          {pages.map((p, i) => (
            <View key={i} style={[styles.page, { width: pageW }]}>
              {p.map((r) => (
                <RaceCard key={r.id} race={r} favorite={favorites.has(r.id)} flat />
              ))}
            </View>
          ))}
          {!pages.length && (
            <View style={[styles.page, styles.pageEmpty, { width: pageW }]}>
              <Text style={styles.muted}>지금 접수 중인 대회 정보가 없어요</Text>
            </View>
          )}
        </ScrollView>

        <SectionHead
          title="이번 주말 대회"
          sub={weekend.length ? `${weekend.length}개 대회가 열려요` : '이번 주말에는 대회가 없어요'}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mini}>
          {weekend.map((r) => (
            <Link key={r.id} href={{ pathname: '/race/[id]', params: { id: r.id } }} asChild>
              <Pressable style={StyleSheet.flatten([styles.card, styles.miniCard])}>
                <Text style={styles.miniDate}>{shortDate(r.date)}</Text>
                <Text style={styles.miniName} numberOfLines={2}>
                  {r.name}
                </Text>
                <Text style={styles.miniMeta} numberOfLines={1}>
                  {r.region} · {distChips(r).join(' ')}
                </Text>
              </Pressable>
            </Link>
          ))}
        </ScrollView>

        <SectionHead title="지역별 대회" sub="우리 동네 대회를 찾아보세요" />
        <View style={[styles.pad, styles.regions]}>
          {REGIONS.map((r) => (
            <Pressable key={r} style={styles.region} onPress={() => goRaces({ tab: 'dom', region: r })}>
              <Text style={styles.regionName}>{r}</Text>
              <Text style={styles.regionCount}>{regionCounts[r] ?? 0}</Text>
            </Pressable>
          ))}
        </View>

        <SectionHead title="내 기록 조회" sub="대회가 끝나면 계측사 사이트에서 확인하세요" />
        <View style={[styles.pad, styles.records]}>
          {RECORD_SITES.map((s) => (
            <Pressable key={s.name} style={[styles.card, styles.record]} onPress={() => Linking.openURL(s.url)}>
              <Ionicons name="stopwatch-outline" size={24} color={colors.brand} />
              <Text style={styles.recordText}>{s.name}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  train: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  trainIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  trainLabel: { fontSize: 12, fontWeight: '700', color: colors.brand },
  trainTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  trainSub: { fontSize: 13, color: colors.textSub, marginTop: 2 },
  favWeather: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  favWeatherText: { fontSize: 13, color: colors.brand, fontWeight: '600', flexShrink: 1 },
  screen: { flex: 1, backgroundColor: colors.bg },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: colors.card,
  },
  logo: { fontSize: 21, fontWeight: '900', color: colors.text, letterSpacing: -0.5 },
  content: { paddingBottom: 40 },
  hero: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 8, backgroundColor: colors.card, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroBadge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 5, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 14, backgroundColor: colors.brandSoft },
  heroBadgeText: { fontSize: 12, fontWeight: '700', color: colors.brand },
  heroTitle: { fontSize: 30, fontWeight: '900', color: colors.text, lineHeight: 39, letterSpacing: -1, marginTop: 14 },
  heroSub: { fontSize: 15, color: colors.textSub, lineHeight: 22, marginTop: 10 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 20, height: 56, paddingLeft: 16, paddingRight: 6, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, ...shadow },
  searchInput: { flex: 1, minWidth: 0, fontSize: 16, color: colors.text },
  searchBtn: { height: 44, paddingHorizontal: 18, borderRadius: 12, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  searchBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  updated: { fontSize: 12, color: colors.textMuted, marginTop: 14, marginBottom: 14 },
  features: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 16, paddingTop: 18 },
  feature: { width: '48%', flexGrow: 1, backgroundColor: colors.card, borderRadius: 18, padding: 16, gap: 4, ...shadow },
  featureIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  featureTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  featureDesc: { fontSize: 13, color: colors.textSub, lineHeight: 19 },
  headline: { padding: 20, backgroundColor: '#1D2430' },
  headlineTitle: { fontSize: 19, fontWeight: '800', color: '#fff' },
  headlineBody: { fontSize: 14, color: '#C9D1DD', lineHeight: 21, marginTop: 8 },
  trend: { padding: 16, gap: 6 },
  trendTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  trendTag: { fontSize: 12, fontWeight: '800', color: colors.brand, backgroundColor: colors.brandSoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 7, overflow: 'hidden' },
  trendSrc: { fontSize: 12, color: colors.textMuted },
  trendTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  trendSum: { fontSize: 14, color: colors.textSub, lineHeight: 20 },
  vCard: { width: 240, overflow: 'hidden' },
  vThumb: { width: 240, height: 135, backgroundColor: colors.chip },
  vTitle: { fontSize: 14, fontWeight: '700', color: colors.text, lineHeight: 20, minHeight: 40 },
  vMeta: { fontSize: 12, color: colors.textMuted },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#EEF0F3',
  },
  noticeIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: colors.urgentBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noticeTag: { fontSize: 14, fontWeight: '700', color: colors.urgentText },
  noticeText: { flex: 1, fontSize: 14, color: colors.text },
  secHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 30, paddingBottom: 14 },
  secTitle: { fontSize: 21, fontWeight: '800', color: colors.text },
  secSub: { fontSize: 14, color: colors.textMuted, marginTop: 3 },
  pad: { paddingHorizontal: 16 },
  card: { backgroundColor: colors.card, borderRadius: 18, ...shadow },
  fav: { flexDirection: 'row', alignItems: 'center', padding: 20, gap: 12 },
  favLabel: { fontSize: 13, color: colors.textMuted },
  favName: { fontSize: 18, fontWeight: '800', color: colors.text },
  favMeta: { fontSize: 13, color: colors.textSub },
  favDd: { fontSize: 34, fontWeight: '900', color: colors.brand },
  favEmpty: { alignItems: 'center', padding: 24, gap: 6, backgroundColor: '#F3F8FF' },
  favEmptyTitle: { fontSize: 18, fontWeight: '800', color: colors.text, marginTop: 4 },
  favEmptySub: { fontSize: 14, color: colors.textSub },
  mainBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 12,
    backgroundColor: colors.brand,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
  },
  mainBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },
  pages: { paddingHorizontal: 16, gap: 12, paddingBottom: 6 },
  page: { backgroundColor: colors.card, borderRadius: 18, overflow: 'hidden', ...shadow },
  pageEmpty: { padding: 30, alignItems: 'center' },
  muted: { fontSize: 14, color: colors.textMuted },
  mini: { paddingHorizontal: 16, gap: 10, paddingBottom: 6 },
  miniCard: { width: 190, padding: 16, gap: 6 },
  miniDate: { fontSize: 13, fontWeight: '700', color: colors.brand },
  miniName: { fontSize: 15, fontWeight: '700', color: colors.text, minHeight: 40 },
  miniMeta: { fontSize: 13, color: colors.textSub },
  regions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  region: {
    width: '23%',
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  regionName: { fontSize: 15, fontWeight: '700', color: colors.text },
  regionCount: { fontSize: 12, color: colors.brand, fontWeight: '700', marginTop: 2 },
  records: { flexDirection: 'row', gap: 10 },
  record: { flex: 1, alignItems: 'center', paddingVertical: 18, gap: 6 },
  recordText: { fontSize: 14, fontWeight: '700', color: colors.text },
  alertRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  noticeTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
  noticeSub: { fontSize: 13, color: colors.textSub, marginTop: 2 },
});
