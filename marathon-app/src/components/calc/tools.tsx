import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { fmtPace, fmtTime, hrZones, RACE_DISTS, riegel, runKcal, toSec } from '@/lib/calc';
import { colors } from '@/lib/theme';
import { DistPicker, Field, Note, Panel, Result, Seg, TimeField } from './ui';

function useTime(init = ['', '', '']) {
  const [h, setH] = useState(init[0]);
  const [m, setM] = useState(init[1]);
  const [s, setS] = useState(init[2]);
  return { h, m, s, onH: setH, onM: setM, onS: setS, sec: toSec(h, m, s) };
}
const num = (v: string) => Number(v) || 0;

// ---------- 페이스 ----------
export function PaceTool() {
  const [mode, setMode] = useState<'pace' | 'time' | 'dist'>('pace');
  const [dist, setDist] = useState('');
  const t = useTime();
  const p = useTime();
  const d = num(dist);
  const paceSec = toSec('', p.m, p.s);

  let result: [string, string] | null = null;
  let rows: [string, string][] = [];
  if (mode === 'pace' && d > 0 && t.sec > 0) {
    const pace = t.sec / d;
    result = ['평균 페이스 (1km)', fmtPace(pace)];
    rows = [
      ['시속', `${(d / (t.sec / 3600)).toFixed(1)} km/h`],
      ['400m 랩', fmtTime(pace * 0.4)],
    ];
  } else if (mode === 'time' && d > 0 && paceSec > 0) {
    result = ['예상 완주 시간', fmtTime(paceSec * d)];
    rows = [['시속', `${(3600 / paceSec).toFixed(1)} km/h`]];
  } else if (mode === 'dist' && t.sec > 0 && paceSec > 0) {
    result = ['달릴 수 있는 거리', `${(t.sec / paceSec).toFixed(2)} km`];
  }

  return (
    <Panel title="페이스 계산기" desc="거리·시간·페이스를 서로 바꿔 계산해요">
      <Seg items={[['pace', '페이스 계산'], ['time', '시간 계산'], ['dist', '거리 계산']]} value={mode} onChange={setMode} />
      {mode !== 'dist' && <DistPicker value={dist} onChange={setDist} />}
      {mode !== 'time' && <TimeField label="시간" {...t} />}
      {mode !== 'pace' && <TimeField label="페이스 (1km당)" {...p} noHour />}
      {result && <Result big={result} rows={rows} />}
    </Panel>
  );
}

// ---------- 칼로리 ----------
export function CalorieTool() {
  const [kg, setKg] = useState('');
  const [dist, setDist] = useState('');
  const t = useTime();
  const kcal = runKcal(num(kg), num(dist));
  return (
    <Panel title="칼로리 계산기" desc="체중과 달린 거리로 소모 칼로리를 추정해요">
      <Field label="체중" value={kg} onChange={setKg} unit="kg" />
      <DistPicker value={dist} onChange={setDist} />
      <TimeField label="달린 시간 (선택)" {...t} />
      {kcal > 0 && (
        <Result
          big={['소모 칼로리', `${Math.round(kcal).toLocaleString()} kcal`]}
          rows={[
            ['밥 한 공기(300kcal) 기준', `약 ${(kcal / 300).toFixed(1)}공기`],
            ...(t.sec > 0 ? ([['시간당 소모', `${Math.round(kcal / (t.sec / 3600))} kcal/h`]] as [string, string][]) : []),
          ]}
        />
      )}
      <Note>* 체중 × 거리 × 1.036 공식으로 계산한 추정치예요. 속도와 지형에 따라 달라질 수 있어요.</Note>
    </Panel>
  );
}

// ---------- 기록 예측 ----------
export function PredictTool() {
  const [dist, setDist] = useState('10');
  const t = useTime();
  const d = num(dist);
  const ok = d > 0 && t.sec > 0;
  return (
    <Panel title="기록 예측 계산기" desc="현재 기록을 바탕으로 다른 거리의 예상 기록을 계산해요">
      <DistPicker label="기록한 거리" value={dist} onChange={setDist} />
      <TimeField label="기록한 시간" {...t} />
      {ok && (
        <Result
          rows={RACE_DISTS.map(([l, km]) => {
            const sec = riegel(t.sec, d, km);
            return [l, `${fmtTime(sec)}  (${fmtPace(sec / km)})`];
          })}
        />
      )}
      <Note>* 리겔(Riegel) 공식 기준이에요. 목표 거리에 맞는 훈련을 충분히 했다는 가정이라, 풀코스는 실제로 더 걸리는 경우가 많아요.</Note>
    </Panel>
  );
}

// ---------- 심박 존 ----------
export function HeartTool() {
  const [age, setAge] = useState('');
  const [rest, setRest] = useState('');
  const ok = num(age) > 0 && num(rest) > 0;
  const z = ok ? hrZones(num(age), num(rest)) : null;
  return (
    <Panel title="심박 존 계산기" desc="카보넨 공식으로 나에게 맞는 심박 구간을 계산해요">
      <Field label="나이" value={age} onChange={setAge} unit="세" />
      <Field
        label="안정시 심박수"
        value={rest}
        onChange={setRest}
        unit="bpm"
        hint="* 아침에 깨자마자 또는 충분히 쉰 뒤 잰 심박수를 입력하세요"
      />
      {z && (
        <View style={st.zones}>
          <Text style={st.zMax}>최대 심박 약 {z.max} bpm</Text>
          {z.zones.map((x, i) => (
            <View key={x.name} style={st.zRow}>
              <View style={[st.zBar, { backgroundColor: ['#8EC5FF', '#4FA3FF', '#2F7BF5', '#F59F00', '#F0443C'][i] }]} />
              <View style={{ flex: 1 }}>
                <Text style={st.zName}>{x.name}</Text>
                <Text style={st.zDesc}>{x.desc}</Text>
              </View>
              <Text style={st.zVal}>
                {x.range[0]}–{x.range[1]}
              </Text>
            </View>
          ))}
        </View>
      )}
      <Note>* 추정치예요. 실제 심박 구간은 체력과 건강 상태에 따라 다를 수 있어요.</Note>
    </Panel>
  );
}

const st = StyleSheet.create({
  zones: { borderRadius: 16, backgroundColor: '#F7F8FA', padding: 12, gap: 4 },
  zMax: { fontSize: 13, fontWeight: '700', color: colors.textSub, paddingHorizontal: 4, paddingBottom: 6 },
  zRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingHorizontal: 4 },
  zBar: { width: 6, height: 34, borderRadius: 3 },
  zName: { fontSize: 15, fontWeight: '700', color: colors.text },
  zDesc: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  zVal: { fontSize: 16, fontWeight: '800', color: colors.text },
});
