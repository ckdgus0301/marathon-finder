// 대회 당일 모드 (홈 맨 위): 출발 카운트다운 · 시간대별 날씨 · 준비물 체크 · 기록 조회
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { RECORD_SITES } from '@/data/races';
import { formatDate } from '@/lib/date';
import {
  CHECKLIST,
  checkStore,
  DEFAULT_START,
  type RaceDayTarget,
  setStart,
  START_CHOICES,
  startStore,
  startTime,
  toggleCheck,
} from '@/lib/raceDay';
import { colors, shadow } from '@/lib/theme';
import { clothingTip, raceGeo, useRaceHourly } from '@/lib/weather';

type IconName = keyof typeof Ionicons.glyphMap;
const naverMap = (q: string) => `https://map.naver.com/p/search/${encodeURIComponent(q)}`;
const pad = (n: number) => String(n).padStart(2, '0');

function countdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return d > 0 ? `${d}일 ${h}시간 ${m}분` : `${pad(h)}:${pad(m)}:${pad(s % 60)}`;
}

function Action({ icon, label, onPress, filled }: { icon: IconName; label: string; onPress: () => void; filled?: boolean }) {
  return (
    <Pressable style={[st.action, filled && st.actionFill]} onPress={onPress}>
      <Ionicons name={icon} size={18} color={filled ? '#fff' : colors.brand} />
      <Text style={[st.actionText, filled && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export function RaceDayPanel({ target }: { target: RaceDayTarget }) {
  const { race, days, real } = target;
  const starts = startStore.use();
  const checks = checkStore.use();
  const start = starts[race.id] ?? DEFAULT_START;
  const startAt = startTime(race.date, start);
  const [now, setNow] = useState(() => Date.now());
  const [editStart, setEditStart] = useState(false);
  const [listOpen, setListOpen] = useState(days === 1);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const hourly = useRaceHourly(raceGeo(race) ? race : undefined);

  const done = checks[race.id] ?? [];
  const left = startAt - now;
  // 대략적인 레이스 시간이 지나면 '완주 축하' 화면으로
  const raceHours = race.tags.includes('full') ? 5 : race.tags.includes('half') ? 2.5 : 1.5;
  const phase = left > 0 ? 'before' : -left < raceHours * 3600e3 ? 'running' : 'after';
  const place = race.location ? `${race.region ?? ''} ${race.location}`.trim() : undefined;

  const startHour = Number(start.slice(0, 2));
  const during = hourly?.filter((x) => x.hour >= startHour && x.hour <= startHour + Math.ceil(raceHours)) ?? [];
  const atStart = hourly?.find((x) => x.hour === startHour);
  const tip = atStart
    ? clothingTip(atStart.feels, Math.max(0, ...during.map((x) => x.rain)), Math.max(0, ...during.map((x) => x.wind)))
    : '';
  const sites = race.timing?.length ? race.timing.map((t) => ({ name: t.site, url: t.url })) : RECORD_SITES;

  return (
    <View style={{ gap: 12 }}>
      <View style={st.hero}>
        <View style={st.heroTop}>
          <Ionicons name="flag" size={16} color="#fff" />
          <Text style={st.heroBadge}>{days === 1 ? '내일은 대회 날' : '오늘은 대회 날!'}</Text>
        </View>
        <Text style={st.heroName} numberOfLines={2}>
          {race.name}
        </Text>
        <Text style={st.heroMeta} numberOfLines={1}>
          {formatDate(race.date)}
          {race.location ? ` · ${race.location}` : race.region ? ` · ${race.region}` : ''}
        </Text>

        <View style={st.countBox}>
          {phase === 'before' ? (
            <>
              <Text style={st.countLabel}>출발까지</Text>
              <Text style={st.count}>{countdown(left)}</Text>
            </>
          ) : phase === 'running' ? (
            <>
              <Text style={st.countLabel}>레이스 중</Text>
              <Text style={st.countDone}>끝까지 화이팅! 🏃</Text>
            </>
          ) : (
            <>
              <Text style={st.countLabel}>수고하셨어요</Text>
              <Text style={st.countDone}>완주를 축하해요! 🎉</Text>
            </>
          )}
          <Pressable style={st.startBtn} onPress={() => setEditStart((v) => !v)} hitSlop={8}>
            <Text style={st.startText}>출발 {start}</Text>
            <Ionicons name="create-outline" size={14} color="#fff" />
          </Pressable>
        </View>
        {editStart && (
          <View style={st.startChips}>
            {START_CHOICES.map((t) => (
              <Pressable
                key={t}
                style={[st.startChip, t === start && st.startChipOn]}
                onPress={() => {
                  setStart(race.id, t);
                  setEditStart(false);
                }}
              >
                <Text style={[st.startChipText, t === start && { color: colors.brand }]}>{t}</Text>
              </Pressable>
            ))}
            <Text style={st.startHint}>대회 요강의 출발 시각으로 맞춰 주세요 (종목마다 다를 수 있어요)</Text>
          </View>
        )}
      </View>

      {!!hourly?.length && (
        <View style={st.card}>
          <Text style={st.cardTitle}>시간대별 날씨</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {hourly.map((x) => {
              const on = x.hour === startHour;
              return (
                <View key={x.hour} style={[st.hour, on && st.hourOn]}>
                  <Text style={[st.hourLabel, on && { color: colors.brand }]}>{on ? '출발' : `${x.hour}시`}</Text>
                  <Ionicons name={x.icon as IconName} size={22} color={on ? colors.brand : colors.textSub} />
                  <Text style={st.hourTemp}>{x.temp}°</Text>
                  <Text style={st.hourSub}>체감 {x.feels}°</Text>
                  <Text style={[st.hourSub, x.rain >= 50 && { color: colors.brand, fontWeight: '700' }]}>💧{x.rain}%</Text>
                </View>
              );
            })}
          </ScrollView>
          {!!tip && <Text style={st.tip}>👕 {tip}</Text>}
        </View>
      )}

      <View style={st.card}>
        <Pressable style={st.listHead} onPress={() => setListOpen((v) => !v)}>
          <Text style={st.cardTitle}>준비물 체크</Text>
          <Text style={[st.listCount, done.length === CHECKLIST.length && { color: colors.brand }]}>
            {done.length === CHECKLIST.length ? '준비 끝!' : `${done.length}/${CHECKLIST.length}`}
          </Text>
          <Ionicons name={listOpen ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textMuted} />
        </Pressable>
        {listOpen &&
          CHECKLIST.map((it) => {
            const on = done.includes(it.id);
            return (
              <Pressable key={it.id} style={st.item} onPress={() => toggleCheck(race.id, it.id)}>
                <Ionicons name={on ? 'checkbox' : 'square-outline'} size={22} color={on ? colors.brand : '#C5CAD1'} />
                <Text style={[st.itemText, on && st.itemDone]}>{it.label}</Text>
              </Pressable>
            );
          })}
      </View>

      <View style={st.card}>
        <Text style={st.cardTitle}>{phase === 'after' ? '기록 조회' : '대회 후 기록 조회'}</Text>
        <View style={st.siteRow}>
          {sites.map((x) => (
            <Pressable key={x.url} style={st.site} onPress={() => Linking.openURL(x.url)}>
              <Ionicons name="stopwatch-outline" size={16} color={colors.brand} />
              <Text style={st.siteText}>{x.name}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={st.actions}>
        {real && (
          <Action icon="information-circle-outline" label="대회 정보" onPress={() => router.push({ pathname: '/race/[id]', params: { id: race.id } })} />
        )}
        {place && <Action icon="navigate-outline" label="길찾기" onPress={() => Linking.openURL(naverMap(place))} />}
        {phase !== 'before' && (
          <Action
            filled
            icon="medal-outline"
            label="완주 기록 남기기"
            onPress={() => router.push({ pathname: '/record-edit', params: real ? { raceId: race.id } : {} })}
          />
        )}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: colors.brand, borderRadius: 22, padding: 20, gap: 4, ...shadow },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroBadge: { color: '#fff', fontSize: 14, fontWeight: '800' },
  heroName: { color: '#fff', fontSize: 22, fontWeight: '900', marginTop: 6 },
  heroMeta: { color: '#DCE8FF', fontSize: 13, fontWeight: '600' },
  countBox: { marginTop: 14, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 16, padding: 16, alignItems: 'center', gap: 2 },
  countLabel: { color: '#DCE8FF', fontSize: 13, fontWeight: '700' },
  count: { color: '#fff', fontSize: 40, fontWeight: '900', letterSpacing: 1, fontVariant: ['tabular-nums'] },
  countDone: { color: '#fff', fontSize: 26, fontWeight: '900', marginVertical: 6 },
  startBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  startText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  startChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  startChip: { backgroundColor: 'rgba(255,255,255,0.18)', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18 },
  startChipOn: { backgroundColor: '#fff' },
  startChipText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  startHint: { width: '100%', color: '#DCE8FF', fontSize: 12, marginTop: 2 },
  card: { backgroundColor: colors.card, borderRadius: 18, padding: 16, gap: 10, ...shadow },
  cardTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  hour: { width: 66, alignItems: 'center', gap: 3, paddingVertical: 10, borderRadius: 14, backgroundColor: colors.chip },
  hourOn: { backgroundColor: colors.brandSoft },
  hourLabel: { fontSize: 12, fontWeight: '700', color: colors.textSub },
  hourTemp: { fontSize: 16, fontWeight: '800', color: colors.text },
  hourSub: { fontSize: 11, color: colors.textMuted },
  tip: { fontSize: 13, lineHeight: 19, color: colors.textSub },
  listHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  listCount: { flex: 1, textAlign: 'right', fontSize: 14, fontWeight: '800', color: colors.textMuted },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  itemText: { flex: 1, fontSize: 15, color: colors.text },
  itemDone: { color: colors.textMuted, textDecorationLine: 'line-through' },
  siteRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  site: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.brandSoft, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12 },
  siteText: { fontSize: 14, fontWeight: '700', color: colors.brand },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  action: { flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 48, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  actionFill: { backgroundColor: colors.brand, borderColor: colors.brand },
  actionText: { fontSize: 15, fontWeight: '700', color: colors.brand },
});
