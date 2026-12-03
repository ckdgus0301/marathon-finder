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

