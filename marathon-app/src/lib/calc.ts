// 러닝 계산 공식 모음 (모두 추정치)

export const RACE_DISTS: [string, number][] = [
  ['5km', 5],
  ['10km', 10],
  ['하프', 21.0975],
  ['풀코스', 42.195],
];

export const toSec = (h: string, m: string, s: string) =>
  (Number(h) || 0) * 3600 + (Number(m) || 0) * 60 + (Number(s) || 0);

/** 초 → 3:28:41 / 28:41 */
export function fmtTime(sec: number): string {
  if (!isFinite(sec) || sec <= 0) return '-';
  const t = Math.round(sec);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  const mm = String(m).padStart(h ? 2 : 1, '0');
  return h ? `${h}:${mm}:${String(s).padStart(2, '0')}` : `${mm}:${String(s).padStart(2, '0')}`;
}

/** 초/km → 4'57" */
export function fmtPace(secPerKm: number): string {
  if (!isFinite(secPerKm) || secPerKm <= 0) return '-';
  const t = Math.round(secPerKm);
  return `${Math.floor(t / 60)}'${String(t % 60).padStart(2, '0')}"`;
}

/** Riegel 공식: 다른 거리 예상 기록 */
export const riegel = (t1: number, d1: number, d2: number) => t1 * Math.pow(d2 / d1, 1.06);

/** 잭 다니엘스 VDOT (거리 km, 시간 초) */
export function vdot(distKm: number, sec: number): number {
  const t = sec / 60;
  const v = (distKm * 1000) / t;
  const vo2 = -4.6 + 0.182258 * v + 0.000104 * v * v;
  const pct = 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t);
  return vo2 / pct;
}

/** VDOT의 일정 비율(%) 강도에서의 페이스 (초/km) */
export function paceAt(vd: number, pct: number): number {
  const vo2 = vd * pct;
  const a = 0.000104;
  const b = 0.182258;
  const c = -(4.6 + vo2);
  const v = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a); // m/분
  return (1000 / v) * 60;
}

export const TRAINING_ZONES: { key: string; name: string; pct: number; desc: string }[] = [
  { key: 'E', name: '이지런 (E)', pct: 0.7, desc: '대화가 가능한 편한 속도. 주간 거리의 대부분' },
  { key: 'M', name: '마라톤 페이스 (M)', pct: 0.845, desc: '풀코스 목표 속도로 달리는 훈련' },
  { key: 'T', name: '역치 (T)', pct: 0.905, desc: '20~30분 버틸 수 있는 "편하게 힘든" 속도' },
  { key: 'I', name: '인터벌 (I)', pct: 1.0, desc: '3~5분 반복, 같은 시간 휴식' },
  { key: 'R', name: '반복 (R)', pct: 1.1, desc: '200~400m 빠르게, 충분히 휴식' },
];

/** 심박 존 (카보넨) */
export function hrZones(age: number, rest: number) {
  const max = 220 - age;
  const hrr = max - rest;
  const z = (p: number) => Math.round(rest + hrr * p);
  return {
    max,
    zones: [
      { name: 'Z1 회복', range: [z(0.5), z(0.6)], desc: '가벼운 회복 조깅' },
      { name: 'Z2 유산소', range: [z(0.6), z(0.7)], desc: '지구력 기초, 장거리' },
      { name: 'Z3 템포', range: [z(0.7), z(0.8)], desc: '마라톤 페이스 부근' },
      { name: 'Z4 역치', range: [z(0.8), z(0.9)], desc: '역치·하프 페이스' },
      { name: 'Z5 최대', range: [z(0.9), max], desc: '인터벌·스퍼트' },
    ],
  };
}

/** 러닝 소모 칼로리 ≈ 체중(kg) × 거리(km) × 1.036 */
export const runKcal = (kg: number, km: number) => kg * km * 1.036;

/** 체중 변화에 따른 기록 변화 추정 (에너지 소모가 체중에 비례한다고 가정) */
export const weightAdjusted = (sec: number, from: number, to: number) => sec * (to / from);
