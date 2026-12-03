import { Ionicons } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';
import { useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { fmtPace, fmtTime, RACE_DISTS, toSec } from '@/lib/calc';
import { todayKST } from '@/data/races';
import { colors } from '@/lib/theme';
import { Field, Panel, Seg, TimeField } from './ui';

type Theme = 'light' | 'night' | 'blue';
const THEMES: Record<Theme, { bg: string; text: string; sub: string; box: string; boxText: string; accent: string }> = {
  light: { bg: '#FFFFFF', text: '#14181F', sub: '#7A828E', box: '#14181F', boxText: '#FFFFFF', accent: '#2F7BF5' },
  night: { bg: '#11151C', text: '#FFFFFF', sub: '#8E97A5', box: '#232A35', boxText: '#FFFFFF', accent: '#7FB0FF' },
  blue: { bg: '#2F7BF5', text: '#FFFFFF', sub: '#CFE0FF', box: '#FFFFFF', boxText: '#14181F', accent: '#FFFFFF' },
};

export function FinisherCardTool() {
  const [race, setRace] = useState('');
  const [date, setDate] = useState(todayKST().replace(/-/g, '.'));
  const [dist, setDist] = useState('풀코스');
  const [h, setH] = useState('3');
  const [m, setM] = useState('28');
  const [s, setS] = useState('41');
  const [nick, setNick] = useState('');
  const [bib, setBib] = useState('');
  const [theme, setTheme] = useState<Theme>('light');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const card = useRef<any>(null);

  const km = RACE_DISTS.find(([l]) => l === dist)?.[1] ?? 42.195;
  const sec = toSec(h, m, s);
  const c = THEMES[theme];

  const share = async () => {
    try {
      const uri = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile' });
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: '완주 카드 공유' });
    } catch {
      Alert.alert('이미지를 만들지 못했어요', '잠시 후 다시 시도해 주세요.');
    }
  };

  return (
    <Panel title="완주 카드" desc="완주 기록을 공유용 이미지 카드로 만들어요">
      <Field label="대회명" value={race} onChange={setRace} placeholder="예: 2026 서울마라톤" text />
      <Field label="완주일" value={date} onChange={setDate} placeholder="2026.12.03" text />
      <View style={{ gap: 8 }}>
        <Text style={st.label}>거리</Text>
        <Seg items={RACE_DISTS.map(([l]) => [l, l] as [string, string])} value={dist} onChange={setDist} />
      </View>
      <TimeField label="완주 기록" h={h} m={m} s={s} onH={setH} onM={setM} onS={setS} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="닉네임" value={nick} onChange={setNick} placeholder="러너" text />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="배번" value={bib} onChange={setBib} placeholder="4127" />
        </View>
      </View>
      <View style={{ gap: 8 }}>
        <Text style={st.label}>테마</Text>
        <Seg items={[['light', '라이트'], ['night', '나이트'], ['blue', '블루']]} value={theme} onChange={setTheme} />
      </View>

      {/* 카드 미리보기 */}
      <View style={st.previewWrap}>
        <View ref={card} collapsable={false} style={[st.card, { backgroundColor: c.bg }]}>
          <View style={st.cardHead}>
            <Text style={[st.brand, { color: c.accent }]}>RUN 전국 마라톤</Text>
            <View style={[st.headLine, { backgroundColor: c.accent }]} />
          </View>
          <Text style={[st.finished, { color: c.text }]}>FINISHED</Text>
          <Text style={[st.race, { color: c.text }]} numberOfLines={2}>
            {race || '나의 마라톤'}
          </Text>
          <Text style={[st.meta, { color: c.sub }]}>
            {date} · {dist}
          </Text>

          <View style={[st.box, { backgroundColor: c.box }]}>
            <Text style={[st.boxLabel, { color: theme === 'blue' ? '#7A828E' : '#9AA3B0' }]}>완주 기록</Text>
            <Text style={[st.time, { color: c.boxText }]}>{fmtTime(sec)}</Text>
            <View style={[st.boxLine, { backgroundColor: theme === 'blue' ? '#E6E9EE' : 'rgba(255,255,255,0.15)' }]} />
            <View style={{ flexDirection: 'row' }}>
              <View style={{ flex: 1 }}>
                <Text style={[st.boxLabel, { color: '#9AA3B0' }]}>거리</Text>
                <Text style={[st.boxVal, { color: c.boxText }]}>{km}km</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[st.boxLabel, { color: '#9AA3B0' }]}>평균 페이스</Text>
                <Text style={[st.boxVal, { color: c.boxText }]}>{fmtPace(sec / km)}/km</Text>
              </View>
            </View>
          </View>

          <View style={st.foot}>
            <View>
              <Text style={[st.footLabel, { color: c.sub }]}>러너</Text>
              <Text style={[st.nick, { color: c.text }]}>{nick || '러너'}</Text>
            </View>
            {!!bib && (
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[st.bib, { color: c.text }]}>#{bib}</Text>
                <Text style={[st.footLabel, { color: c.sub }]}>배번</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      <Pressable style={st.shareBtn} onPress={share}>
        <Ionicons name="share-outline" size={19} color="#fff" />
        <Text style={st.shareText}>이미지로 저장 · 공유</Text>
      </Pressable>
    </Panel>
  );
}

const st = StyleSheet.create({
  label: { fontSize: 15, fontWeight: '600', color: colors.text },
  previewWrap: { backgroundColor: '#EEF1F5', borderRadius: 20, padding: 14 },
  card: { borderRadius: 18, padding: 22, gap: 4 },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  brand: { fontSize: 12, fontWeight: '900', letterSpacing: 1 },
  headLine: { width: 36, height: 4, borderRadius: 2 },
  finished: { fontSize: 40, fontWeight: '900', letterSpacing: -1.5 },
  race: { fontSize: 20, fontWeight: '800' },
  meta: { fontSize: 13, fontWeight: '600', marginTop: 2 },
  box: { borderRadius: 16, padding: 18, marginTop: 22 },
  boxLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  time: { fontSize: 46, fontWeight: '900', letterSpacing: -1, marginTop: 2 },
  boxLine: { height: 1, marginVertical: 12 },
  boxVal: { fontSize: 18, fontWeight: '800', marginTop: 3 },
  foot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 22 },
  footLabel: { fontSize: 11, fontWeight: '700' },
  nick: { fontSize: 20, fontWeight: '800', marginTop: 2 },
  bib: { fontSize: 28, fontWeight: '900', letterSpacing: -0.5 },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 52,
    borderRadius: 14,
    backgroundColor: colors.brand,
  },
  shareText: { fontSize: 16, fontWeight: '700', color: '#fff' },
});
