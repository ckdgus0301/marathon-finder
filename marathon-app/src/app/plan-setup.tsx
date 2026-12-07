import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Chip } from '@/components/Chip';
import { TimeField } from '@/components/calc/ui';
import { MainButton } from '@/components/my/common';
import { findRace, racesFor, type Race, todayKST, useRaceData } from '@/data/races';
import { fmtTime, toSec } from '@/lib/calc';
import { daysUntil, formatDate } from '@/lib/date';
import { useFavorites } from '@/lib/favorites';
import { LEVELS, type Level, type Plan, PLAN_DISTS, type PlanDist, planStore, savePlan } from '@/lib/plan';
import { colors, shadow } from '@/lib/theme';

const distOf = (r: Race): PlanDist | undefined =>
  (['full', 'half', '10k', '5k'] as const).find((d) => r.tags.includes(d));

export default function PlanSetupScreen() {
  const { raceId } = useLocalSearchParams<{ raceId?: string }>();
  const updated = useRaceData();
  const favorites = useFavorites();
  const existing = planStore.get();
  const init = raceId ? findRace(raceId) : existing?.raceId ? findRace(existing.raceId) : undefined;

  const [race, setRace] = useState<Race | undefined>(init);
  const [manualName, setManualName] = useState(init ? '' : existing?.raceName ?? '');
  const [manualDate, setManualDate] = useState(init ? '' : existing?.raceDate ?? '');
  const [dist, setDist] = useState<PlanDist>((init && distOf(init)) ?? existing?.dist ?? 'half');
  const [level, setLevel] = useState<Level>(existing?.level ?? 'beginner');
  const [days, setDays] = useState<3 | 4 | 5>(existing?.days ?? 4);
  const t = existing?.targetSec ?? 0;
  const [h, setH] = useState(t ? String(Math.floor(t / 3600)) : '');
  const [m, setM] = useState(t ? String(Math.floor((t % 3600) / 60)) : '');
  const [s, setS] = useState(t ? String(t % 60) : '');

  const candidates = useMemo(() => {
    const up = [...racesFor('dom'), ...racesFor('ovs')].filter((r) => !r.cancelled && distOf(r));
    const fav = up.filter((r) => favorites.has(r.id)).sort((a, b) => a.date.localeCompare(b.date));
    return fav.slice(0, 12);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [favorites, updated]);

  const availDists = race ? PLAN_DISTS.filter(([d]) => race.tags.includes(d)) : PLAN_DISTS;
  const raceDate = race?.date ?? manualDate;
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(raceDate) && raceDate > todayKST();
  const weeksLeft = validDate ? Math.ceil(daysUntil(raceDate) / 7) : 0;

  const pick = (r: Race | undefined) => {
    setRace(r);
    if (r) {
      const d = distOf(r);
      if (d && !r.tags.includes(dist)) setDist(d);
    }
  };

  const save = () => {
    const name = race?.name ?? manualName.trim();
    if (!name) return Alert.alert('대회 이름을 입력해 주세요');
    if (!validDate) return Alert.alert('대회 날짜를 확인해 주세요', '오늘 이후 날짜를 2027-03-21 형식으로 입력해 주세요.');
    const sec = toSec(h, m, s);
    const p: Plan = {
      raceId: race?.id,
      raceName: name,
      raceDate,
      dist,
      level,
      days,
      targetSec: sec > 0 ? sec : undefined,
      created: todayKST(),
    };
    savePlan(p);
    router.dismissTo({ pathname: '/my', params: { seg: 'plan', t: String(Date.now()) } });
  };

  return (
    <ScrollView contentContainerStyle={st.container} keyboardShouldPersistTaps="handled">
      <View style={st.card}>
        <Text style={st.label}>1. 목표 대회</Text>
        {candidates.length ? (
          <View style={{ gap: 8 }}>
            {candidates.map((r) => {
              const on = race?.id === r.id;
              return (
                <Pressable key={r.id} style={[st.race, on && st.raceOn]} onPress={() => pick(on ? undefined : r)}>
                  <Text style={[st.raceName, on && { color: colors.brand }]} numberOfLines={1}>
                    {r.name}
                  </Text>
                  <Text style={st.raceMeta}>
                    {formatDate(r.date, true)} · {r.dist}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <Text style={st.hint}>관심 대회(♡)로 저장한 대회가 여기에 나와요. 없으면 아래에 직접 입력하세요.</Text>
        )}
        {race && !candidates.some((c) => c.id === race.id) && (
          <View style={[st.race, st.raceOn]}>
            <Text style={[st.raceName, { color: colors.brand }]}>{race.name}</Text>
            <Text style={st.raceMeta}>{formatDate(race.date, true)}</Text>
          </View>
        )}
        {!race && (
          <View style={{ gap: 8, marginTop: 4 }}>
            <Text style={st.sub}>직접 입력</Text>
            <TextInput style={st.input} placeholder="대회 이름 (예: 2027 서울마라톤)" placeholderTextColor="#B4BAC3" value={manualName} onChangeText={setManualName} />
            <TextInput style={st.input} placeholder="대회 날짜 (예: 2027-03-21)" placeholderTextColor="#B4BAC3" value={manualDate} onChangeText={setManualDate} keyboardType="numbers-and-punctuation" maxLength={10} />
          </View>
        )}
        {validDate && <Text style={st.hint}>대회까지 약 {weeksLeft}주 남았어요{weeksLeft > 20 ? ' (훈련표는 대회 20주 전부터 시작해요)' : ''}.</Text>}
      </View>

      <View style={st.card}>
        <Text style={st.label}>2. 종목</Text>
        <View style={st.chips}>
          {availDists.map(([d, l]) => (
            <Chip key={d} label={l} active={dist === d} onPress={() => setDist(d)} />
          ))}
        </View>
      </View>

      <View style={st.card}>
        <Text style={st.label}>3. 나의 수준</Text>
        {LEVELS.map(([k, l, desc]) => (
          <Pressable key={k} style={[st.opt, level === k && st.raceOn]} onPress={() => setLevel(k)}>
            <Text style={[st.raceName, level === k && { color: colors.brand }]}>{l}</Text>
            <Text style={st.raceMeta}>{desc}</Text>
          </Pressable>
        ))}
      </View>

      <View style={st.card}>
        <Text style={st.label}>4. 일주일에 달릴 수 있는 날</Text>
        <View style={st.chips}>
          {([3, 4, 5] as const).map((d) => (
            <Chip key={d} label={`주 ${d}회`} active={days === d} onPress={() => setDays(d)} />
          ))}
        </View>
      </View>

      <View style={st.card}>
        <Text style={st.label}>5. 목표 기록 (선택)</Text>
        <TimeField label="" h={h} m={m} s={s} onH={setH} onM={setM} onS={setS} />
        <Text style={st.hint}>
          입력하면 훈련마다 권장 페이스를 알려 드려요{toSec(h, m, s) > 0 ? ` · 목표 ${fmtTime(toSec(h, m, s))}` : ''}.
        </Text>
      </View>

      <MainButton label={existing ? '계획 다시 만들기' : '훈련 계획 만들기'} onPress={save} />
      {existing && <Text style={st.hint}>다시 만들면 기존 완료 표시는 지워져요.</Text>}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  container: { padding: 16, gap: 12, paddingBottom: 40 },
  card: { backgroundColor: colors.card, borderRadius: 18, padding: 16, gap: 10, ...shadow },
  label: { fontSize: 16, fontWeight: '800', color: colors.text },
  sub: { fontSize: 13, fontWeight: '700', color: colors.textSub },
  hint: { fontSize: 13, color: colors.textMuted, lineHeight: 19 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  race: { padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, gap: 2 },
  opt: { padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, gap: 2 },
  raceOn: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  raceName: { fontSize: 15, fontWeight: '700', color: colors.text },
  raceMeta: { fontSize: 13, color: colors.textSub },
  input: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.bg,
  },
});
