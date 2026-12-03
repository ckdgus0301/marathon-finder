import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  fmtPace,
  fmtTime,
  hrZones,
  paceAt,
  RACE_DISTS,
  riegel,
  runKcal,
  toSec,
  TRAINING_ZONES,
  vdot,
  weightAdjusted,
} from '@/lib/calc';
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

// ---------- VO2 Max ----------
export function Vo2Tool() {
  const [dist, setDist] = useState('10');
  const t = useTime();
  const d = num(dist);
  const v = d > 0 && t.sec > 0 ? vdot(d, t.sec) : 0;
  const level =
    v >= 60 ? '엘리트급' : v >= 52 ? '상급 러너' : v >= 45 ? '중상급' : v >= 38 ? '중급' : v >= 30 ? '입문' : '초보';
  return (
    <Panel title="VO2 Max 계산기" desc="최근 대회 기록으로 최대 산소 섭취량(VDOT)을 추정해요">
      <DistPicker label="대회 거리" value={dist} onChange={setDist} />
      <TimeField label="기록" {...t} />
      {v > 0 && (
        <Result
          big={['VO2 Max (VDOT)', v.toFixed(1)]}
          rows={[
            ['수준', level],
            ...RACE_DISTS.map(([l, km]) => [`${l} 예상`, fmtTime(riegel(t.sec, d, km))] as [string, string]),
          ]}
        />
      )}
      <Note>* 잭 다니엘스의 VDOT 공식 기준 추정치예요.</Note>
    </Panel>
  );
}

// ---------- 몸무게 변화 ----------
export function WeightTool() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [dist, setDist] = useState('42.195');
  const t = useTime();
  const ok = num(from) > 0 && num(to) > 0 && t.sec > 0 && num(dist) > 0;
  const after = ok ? weightAdjusted(t.sec, num(from), num(to)) : 0;
  const diff = after - t.sec;
  return (
    <Panel title="몸무게 변화 계산기" desc="체중이 바뀌면 기록이 얼마나 달라질지 추정해요">
      <Field label="현재 체중" value={from} onChange={setFrom} unit="kg" />
      <Field label="목표 체중" value={to} onChange={setTo} unit="kg" />
      <DistPicker value={dist} onChange={setDist} />
      <TimeField label="현재 기록" {...t} />
      {ok && (
        <Result
          big={['예상 기록', fmtTime(after)]}
          rows={[
            [diff < 0 ? '단축' : '증가', fmtTime(Math.abs(diff))],
            ['예상 페이스', fmtPace(after / num(dist))],
          ]}
        />
      )}
      <Note>* 달리기에 드는 에너지가 체중에 비례한다고 본 단순 추정이에요. 근력·건강을 해치는 무리한 감량은 오히려 기록을 떨어뜨려요.</Note>
    </Panel>
  );
}

// ---------- 빌드업 훈련 ----------
export function BuildupTool() {
  const [dist, setDist] = useState('10');
  const a = useTime();
  const b = useTime();
  const d = Math.round(num(dist));
  const start = toSec('', a.m, a.s);
  const end = toSec('', b.m, b.s);
  const ok = d >= 2 && start > 0 && end > 0;
  const splits = ok ? Array.from({ length: d }, (_, i) => start + ((end - start) * i) / (d - 1)) : [];
  return (
    <Panel title="빌드업 훈련" desc="천천히 시작해 점점 빨라지는 1km 구간별 페이스를 만들어요">
      <Field label="총 거리" value={dist} onChange={setDist} unit="km" />
      <TimeField label="시작 페이스 (1km)" {...a} noHour />
      <TimeField label="마지막 페이스 (1km)" {...b} noHour />
      {ok && (
        <Result
          big={['총 예상 시간', fmtTime(splits.reduce((x, y) => x + y, 0))]}
          rows={splits.map((p, i) => [`${i + 1}km`, fmtPace(p)] as [string, string])}
        />
      )}
    </Panel>
  );
}

// ---------- 인터벌 훈련 ----------
export function IntervalTool() {
  const [dist, setDist] = useState('10');
  const t = useTime();
  const d = num(dist);
  const v = d > 0 && t.sec > 0 ? vdot(d, t.sec) : 0;
  return (
    <Panel title="훈련 페이스 · 인터벌" desc="최근 기록으로 이지런부터 인터벌까지 훈련 강도별 페이스를 알려 줘요">
      <DistPicker label="최근 대회 거리" value={dist} onChange={setDist} />
      <TimeField label="기록" {...t} />
      {v > 0 && (
        <>
          <View style={st.zones}>
            {TRAINING_ZONES.map((z) => (
              <View key={z.key} style={st.zRow}>
                <View style={{ flex: 1 }}>
                  <Text style={st.zName}>{z.name}</Text>
                  <Text style={st.zDesc}>{z.desc}</Text>
                </View>
                <Text style={st.zVal}>{fmtPace(paceAt(v, z.pct))}/km</Text>
              </View>
            ))}
          </View>
          <Result
            rows={[
              ['400m × 8 (R)', `${fmtTime(paceAt(v, 1.1) * 0.4)} · 휴식 400m 조깅`],
              ['1000m × 5 (I)', `${fmtTime(paceAt(v, 1.0))} · 휴식 2~3분`],
              ['2000m × 3 (T)', `${fmtTime(paceAt(v, 0.905) * 2)} · 휴식 1~2분`],
            ]}
          />
        </>
      )}
      <Note>* 잭 다니엘스 훈련 강도 기준 추정치예요.</Note>
    </Panel>
  );
}

// ---------- 훈련 플랜 ----------
export function PlanTool() {
  const [goal, setGoal] = useState<'10' | 'half' | 'full'>('full');
  const [weeks, setWeeks] = useState('12');
  const [now, setNow] = useState('');
  const w = Math.min(24, Math.max(4, Math.round(num(weeks))));
  const base = num(now);
  const peak = { '10': 50, half: 60, full: 80 }[goal];
  const longMax = { '10': 15, half: 21, full: 32 }[goal];
  const taper = goal === 'full' ? 3 : 2;
  const plan =
    base > 0
      ? Array.from({ length: w }, (_, i) => {
          const wk = i + 1;
          const left = w - wk;
          let km: number;
          if (left < taper) km = peak * [0.4, 0.6, 0.75][left];
          else {
            const p = Math.min(1, i / Math.max(1, w - taper - 1));
            km = base + (Math.max(peak, base) - base) * p;
            if (wk % 4 === 0) km *= 0.75; // 회복 주
          }
          const long = left < taper ? Math.round(km * 0.3) : Math.min(longMax, Math.round(km * 0.35));
          return [`${wk}주차${left === 0 ? ' (대회)' : wk % 4 === 0 && left >= taper ? ' 회복' : ''}`, `${Math.round(km)}km · 장거리 ${long}km`] as [string, string];
        })
      : [];
  return (
    <Panel title="훈련 플랜" desc="대회까지 남은 기간과 현재 주간 거리로 주차별 훈련량을 짜 드려요">
      <Seg items={[['10', '10km'], ['half', '하프'], ['full', '풀코스']]} value={goal} onChange={setGoal} />
      <Field label="대회까지 남은 기간" value={weeks} onChange={setWeeks} unit="주" />
      <Field label="현재 주간 달리기 거리" value={now} onChange={setNow} unit="km" />
      {plan.length > 0 && <Result rows={plan} />}
      <Note>* 4주마다 회복 주를 넣고, 대회 전에는 훈련량을 줄이는(테이퍼링) 일반적인 방식이에요. 주간 거리는 한 번에 10% 넘게 늘리지 않는 게 안전해요.</Note>
    </Panel>
  );
}

// ---------- 페이스 밴드 ----------
export function PaceBandTool() {
  const [dist, setDist] = useState('42.195');
  const [step, setStep] = useState<'1' | '5'>('5');
  const t = useTime();
  const d = num(dist);
  const ok = d > 0 && t.sec > 0;
  const pace = ok ? t.sec / d : 0;
  const marks: number[] = [];
  if (ok) {
    for (let k = Number(step); k < d; k += Number(step)) marks.push(k);
    if (d > 21.0975 && step === '5') marks.push(21.0975);
    marks.push(d);
  }
  const sorted = [...new Set(marks)].sort((a, b) => a - b);
  return (
    <Panel title="페이스 밴드" desc="목표 기록을 위한 구간별 통과 시간표예요. 캡처해서 대회 때 보세요">
      <DistPicker value={dist} onChange={setDist} />
      <TimeField label="목표 기록" {...t} />
      <Seg items={[['5', '5km마다'], ['1', '1km마다']]} value={step} onChange={setStep} />
      {ok && (
        <Result
          big={['목표 페이스', `${fmtPace(pace)}/km`]}
          rows={sorted.map((k) => [k === 21.0975 ? '하프 지점' : k === d ? `${d === 42.195 ? '풀코스' : `${d}km`} 완주` : `${k}km`, fmtTime(pace * k)] as [string, string])}
        />
      )}
    </Panel>
  );
}

// ---------- 에너지 전략 ----------
export function EnergyTool() {
  const [kg, setKg] = useState('');
  const t = useTime();
  const hours = t.sec / 3600;
  const ok = num(kg) > 0 && t.sec > 0;
  const gels = ok ? Math.max(0, Math.round((t.sec / 60 - 45) / 35)) : 0;
  return (
    <Panel title="에너지 전략" desc="풀코스·하프 레이스의 탄수화물 보충과 수분 섭취 계획이에요">
      <Field label="체중" value={kg} onChange={setKg} unit="kg" />
      <TimeField label="목표 기록" {...t} />
      {ok && (
        <Result
          rows={[
            ['대회 1~2일 전 탄수화물', `하루 ${Math.round(num(kg) * 8)}~${Math.round(num(kg) * 10)}g`],
            ['대회 3~4시간 전 식사', `탄수화물 ${Math.round(num(kg) * 1)}~${Math.round(num(kg) * 2)}g`],
            ['레이스 중 탄수화물', `시간당 ${hours > 2.5 ? '60~90' : '30~60'}g`],
            ['에너지젤 (25g 기준)', gels ? `${gels}개 · 출발 45분 후부터 30~40분마다` : '필요 적음'],
            ['수분', `시간당 400~800ml · 총 ${(hours * 0.4).toFixed(1)}~${(hours * 0.8).toFixed(1)}L`],
          ]}
        />
      )}
      <Note>* 일반적인 스포츠 영양 가이드 기준이에요. 젤은 대회 전 훈련에서 미리 먹어 보고 몸에 맞는지 확인하세요.</Note>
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
