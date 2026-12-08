import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Chip } from '@/components/Chip';
import { TimeField } from '@/components/calc/ui';
import { MainButton } from '@/components/my/common';
import { findRace, findRaceLoose, REGIONS, todayKST } from '@/data/races';
import { fmtPace, toSec } from '@/lib/calc';
import { deleteRecord, REC_DISTS, type RecDist, recDistKm, recordStore, saveRecord } from '@/lib/records';
import { colors, shadow } from '@/lib/theme';

export default function RecordEditScreen() {
  const { id, raceId } = useLocalSearchParams<{ id?: string; raceId?: string }>();
  const existing = id ? recordStore.get().find((r) => r.id === id) : undefined;
  const race = raceId ? findRace(raceId) : undefined;
  const firstDist = (race && (['full', 'half', '10k', '5k'] as const).find((d) => race.tags.includes(d))) ?? 'half';

  const [name, setName] = useState(existing?.name ?? race?.name ?? '');
  const [date, setDate] = useState(existing?.date ?? race?.date ?? todayKST());
  const [dist, setDist] = useState<RecDist>(existing?.dist ?? firstDist);
  const [km, setKm] = useState(existing?.km ? String(existing.km) : '');
  const t = existing?.sec ?? 0;
  const [h, setH] = useState(t ? String(Math.floor(t / 3600)) : '');
  const [m, setM] = useState(t ? String(Math.floor((t % 3600) / 60)) : '');
  const [s, setS] = useState(t ? String(t % 60) : '');
  const [memo, setMemo] = useState(existing?.memo ?? '');
  // 지역: 대회와 연결된 기록이면 대회 지역을 미리 골라 둔다 (러닝 결산 완주 지도에 쓰임)
  const linked = existing?.raceId ? findRaceLoose(existing.raceId) : race;
  const auto = linked ? (linked.kind === 'ovs' ? '해외' : linked.region) : undefined;
  const [region, setRegion] = useState<string | undefined>(existing?.region ?? auto);

  const sec = toSec(h, m, s);
  const dkm = recDistKm(dist, Number(km) || 0);

  const save = () => {
    if (!name.trim()) return Alert.alert('대회 이름을 입력해 주세요');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return Alert.alert('날짜를 2026-12-05 형식으로 입력해 주세요');
    if (dist === 'etc' && !(Number(km) > 0)) return Alert.alert('거리를 km로 입력해 주세요');
    if (sec <= 0) return Alert.alert('완주 기록을 입력해 주세요');
    saveRecord({
      id: existing?.id,
      name: name.trim(),
      date,
      dist,
      km: dist === 'etc' ? Number(km) : undefined,
      sec,
      raceId: existing?.raceId ?? race?.id,
      memo: memo.trim() || undefined,
      region: region || undefined,
    });
    router.back();
  };

  return (
    <ScrollView contentContainerStyle={st.container} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: existing ? '기록 수정' : '기록 추가' }} />
      <View style={st.card}>
        <Text style={st.label}>대회 이름</Text>
        <TextInput style={st.input} value={name} onChangeText={setName} placeholder="예: 2026 JTBC 마라톤" placeholderTextColor="#B4BAC3" />
        <Text style={st.label}>날짜</Text>
        <TextInput style={st.input} value={date} onChangeText={setDate} placeholder="2026-12-05" placeholderTextColor="#B4BAC3" keyboardType="numbers-and-punctuation" maxLength={10} />
      </View>

      <View style={st.card}>
        <Text style={st.label}>종목</Text>
        <View style={st.chips}>
          {REC_DISTS.map(([d, l]) => (
            <Chip key={d} label={l} active={dist === d} onPress={() => setDist(d)} />
          ))}
        </View>
        {dist === 'etc' && (
          <TextInput style={st.input} value={km} onChangeText={setKm} placeholder="거리 (km)" placeholderTextColor="#B4BAC3" keyboardType="decimal-pad" />
        )}
      </View>

      <View style={st.card}>
        <TimeField label="완주 기록" h={h} m={m} s={s} onH={setH} onM={setM} onS={setS} />
        {sec > 0 && dkm > 0 && <Text style={st.pace}>평균 페이스 {fmtPace(sec / dkm)}/km</Text>}
        <Text style={st.label}>메모 (선택)</Text>
        <TextInput style={st.input} value={memo} onChangeText={setMemo} placeholder="예: 첫 서브4, 후반 쥐남" placeholderTextColor="#B4BAC3" />
      </View>

      <View style={st.card}>
        <Text style={st.label}>지역 (선택)</Text>
        <Text style={st.hint}>러닝 결산의 완주 지도에 표시돼요.</Text>
        <View style={st.chips}>
          {[...REGIONS, '해외'].map((r) => (
            <Chip key={r} label={r} active={region === r} onPress={() => setRegion(region === r ? undefined : r)} />
          ))}
        </View>
      </View>

      <MainButton label="저장" onPress={save} />
      {existing && (
        <MainButton
          outline
          label="기록 삭제"
          icon="trash-outline"
          onPress={() =>
            Alert.alert('기록 삭제', '이 기록을 지울까요?', [
              { text: '취소', style: 'cancel' },
              {
                text: '삭제',
                style: 'destructive',
                onPress: () => {
                  deleteRecord(existing.id);
                  router.back();
                },
              },
            ])
          }
        />
      )}
      <Text style={st.hint}>
        기록은 이 휴대폰에만 저장돼요. 앱을 지우면 기록도 함께 지워지니 알림·설정의 &apos;백업 파일 만들기&apos;로 보관해 두세요.
      </Text>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  container: { padding: 16, gap: 12, paddingBottom: 40 },
  card: { backgroundColor: colors.card, borderRadius: 18, padding: 16, gap: 10, ...shadow },
  label: { fontSize: 15, fontWeight: '800', color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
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
  pace: { fontSize: 14, fontWeight: '700', color: colors.brand },
  hint: { fontSize: 12, color: colors.textMuted, lineHeight: 18 },
});
