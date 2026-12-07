// D-day 훈련 계획표: 목표 대회일·종목·수준·주간 훈련일수로 주별 계획을 만든다.
// 일반적인 마라톤 훈련 원칙(점진적 증가, 4주마다 회복 주, 대회 전 테이퍼)을 따른 참고용 계획이다.
import { fmtPace, riegel } from '@/lib/calc';
import { todayKST } from '@/data/races';
import { addDays, createStore } from '@/lib/store';

export type PlanDist = 'full' | 'half' | '10k' | '5k';
export type Level = 'beginner' | 'inter' | 'adv';

export const PLAN_DISTS: [PlanDist, string, number][] = [
  ['full', '풀', 42.195],
  ['half', '하프', 21.0975],
  ['10k', '10km', 10],
  ['5k', '5km', 5],
];
export const LEVELS: [Level, string, string][] = [
  ['beginner', '입문', '이 거리를 처음 뛰거나 완주가 목표'],
  ['inter', '중급', '완주 경험이 있고 기록을 줄이고 싶음'],
  ['adv', '상급', '꾸준히 훈련 중, 개인 기록 도전'],
];

export interface Plan {
  raceId?: string;
  raceName: string;
  raceDate: string;
  dist: PlanDist;
  level: Level;
  days: 3 | 4 | 5;
  targetSec?: number;
  created: string;
}

export const planStore = createStore<Plan | null>('plan:v1', null);
export const doneStore = createStore<string[]>('plan:done:v1', []);

export function savePlan(p: Plan) {
  planStore.set(p);
  doneStore.set([]);
}
export function clearPlan() {
  planStore.set(null);
  doneStore.set([]);
}
export function toggleDone(id: string) {
  doneStore.update((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]));
}

export type SessionType = 'easy' | 'long' | 'tempo' | 'interval' | 'strides' | 'race';
export const SESSION_LABEL: Record<SessionType, string> = {
  easy: '가볍게 달리기',
  long: '장거리',
  tempo: '템포런',
  interval: '인터벌',
  strides: '가볍게 + 질주',
  race: '대회',
};
export const SESSION_COLOR: Record<SessionType, string> = {
  easy: '#12B886',
  long: '#2F7BF5',
  tempo: '#F59F00',
  interval: '#F0443C',
  strides: '#12B886',
  race: '#6E4FE0',
};

export interface Session {
  id: string;
  date: string;
  type: SessionType;
  km: number;
  desc: string;
}
export interface Week {
  no: number; // 1부터
  start: string; // 월요일
  phase: string;
  km: number;
  sessions: Session[];
}

// 종목·수준별 최장 장거리, 최대 주간 거리(km)
const LONG: Record<PlanDist, [number, number, number]> = {
  full: [30, 32, 35],
  half: [16, 19, 22],
  '10k': [10, 13, 16],
  '5k': [6, 8, 11],
};
const PEAK: Record<PlanDist, [number, number, number]> = {
  full: [48, 58, 72],
  half: [26, 36, 48],
  '10k': [18, 28, 38],
  '5k': [13, 20, 30],
};
const TAPER_WEEKS: Record<PlanDist, number> = { full: 3, half: 2, '10k': 1, '5k': 1 };
const MAX_WEEKS = 20;

const lvIdx = (l: Level) => (l === 'beginner' ? 0 : l === 'inter' ? 1 : 2);
const r1 = (n: number) => Math.max(3, Math.round(n));

/** 목표 기록으로 훈련 페이스(초/km) 추정 */
export function paces(p: Plan) {
  if (!p.targetSec) return null;
  const km = PLAN_DISTS.find((d) => d[0] === p.dist)![2];
  const pace = (d: number) => riegel(p.targetSec!, km, d) / d;
  const mp = pace(42.195);
  return {
    race: p.targetSec / km,
    easy: mp * 1.15,
    long: mp * 1.07,
    tempo: pace(21.0975) * 1.01,
    interval: pace(5),
  };
}

function mondayOf(date: string) {
  const d = new Date(`${date}T00:00:00`);
  return addDays(date, -((d.getDay() + 6) % 7));
}

/** 요일별 훈련 배치 (0=월 … 6=일) */
const LAYOUT: Record<3 | 4 | 5, [number, 'easy' | 'q' | 'long'][]> = {
  3: [[1, 'easy'], [3, 'q'], [6, 'long']],
  4: [[1, 'easy'], [2, 'q'], [4, 'easy'], [6, 'long']],
  5: [[1, 'easy'], [2, 'q'], [3, 'easy'], [5, 'easy'], [6, 'long']],
};

export function buildWeeks(p: Plan): Week[] {
  const li = lvIdx(p.level);
  const longPeak = LONG[p.dist][li];
  const volPeak = PEAK[p.dist][li] * (p.days === 3 ? 0.85 : p.days === 5 ? 1.1 : 1);
  const raceMon = mondayOf(p.raceDate);
  const firstMon = mondayOf(todayKST());
  let total = Math.round((new Date(raceMon).getTime() - new Date(firstMon).getTime()) / (7 * 86400e3)) + 1;
  // 대회가 20주보다 멀면 대회 20주 전부터 시작하는 계획으로 만든다
  total = Math.min(MAX_WEEKS, Math.max(1, total));
  const startNo = 1;
  const taper = Math.min(TAPER_WEEKS[p.dist], Math.max(1, total - 1));
  const build = Math.max(1, total - taper);
  const pc = paces(p);
  const pace = (k: keyof NonNullable<typeof pc>) => (pc ? ` · ${fmtPace(pc[k])}/km` : '');

  const weeks: Week[] = [];
  for (let no = startNo; no <= total; no++) {
    const start = addDays(raceMon, -(total - no) * 7);
    const isRaceWeek = no === total;
    let factor: number;
    let longF: number; // 장거리는 주간 거리보다 낮은 곳에서 시작해 천천히 늘린다
    let phase: string;
    if (no > build) {
      const k = no - build; // 테이퍼 1..taper
      factor = isRaceWeek ? 0.4 : k === taper - 1 || taper === 1 ? 0.6 : 0.75;
      longF = factor;
      phase = isRaceWeek ? '대회 주' : '테이퍼(회복)';
    } else {
      const prog = build === 1 ? 1 : (no - 1) / (build - 1);
      factor = 0.55 + 0.45 * prog;
      longF = 0.4 + 0.6 * prog;
      const recovery = no % 4 === 0 && no < build;
      if (recovery) {
        factor *= 0.8;
        longF *= 0.8;
      }
      phase = recovery ? '회복 주' : prog < 0.35 ? '기초' : prog < 0.75 ? '강화' : '최고조';
    }
    if (isRaceWeek) phase = '대회 주';
    const vol = volPeak * factor;
    const longKm = isRaceWeek ? 0 : Math.min(longPeak, longPeak * longF);
    const qKm = vol * 0.22;
    const easyCount = LAYOUT[p.days].filter(([, t]) => t === 'easy').length;
    const easyMin = p.dist === 'full' ? 6 : p.dist === 'half' ? 5 : 3;
    const easyKm = Math.max(easyMin, (vol - longKm - qKm) / Math.max(1, easyCount));
    const quality: SessionType =
      p.level === 'beginner' && no <= build / 2 ? 'strides' : no % 2 === 0 ? 'interval' : 'tempo';

    const sessions: Session[] = [];
    for (const [dow, kind] of LAYOUT[p.days]) {
      const date = addDays(start, dow);
      if (date > p.raceDate) continue;
      if (isRaceWeek && kind === 'long') continue;
      const id = `${start}-${dow}`;
      if (kind === 'long') {
        sessions.push({ id, date, type: 'long', km: r1(longKm), desc: `천천히 오래 달리기${pace('long')}` });
      } else if (kind === 'q') {
        const km = r1(isRaceWeek ? 5 : qKm);
        if (isRaceWeek) sessions.push({ id, date, type: 'strides', km, desc: '가볍게 달리고 마지막 100m 질주 4번' });
        else if (quality === 'tempo')
          sessions.push({ id, date, type: 'tempo', km, desc: `워밍업 2km → 템포 ${Math.max(2, km - 4)}km → 정리 2km${pace('tempo')}` });
        else if (quality === 'interval')
          sessions.push({
            id,
            date,
            type: 'interval',
            km,
            desc: `워밍업 2km → ${p.dist === 'full' || p.dist === 'half' ? '1km × 5' : '400m × 8'} 빠르게(사이 2분 조깅) → 정리${pace('interval')}`,
          });
        else sessions.push({ id, date, type: 'strides', km, desc: '편하게 달린 뒤 100m 가볍게 질주 4~6번' });
      } else {
        sessions.push({ id, date, type: 'easy', km: r1(isRaceWeek ? Math.min(easyKm, 5) : easyKm), desc: `대화할 수 있는 편한 속도${pace('easy')}` });
      }
    }
    if (isRaceWeek) {
      const km = PLAN_DISTS.find((d) => d[0] === p.dist)![2];
      sessions.push({
        id: `${start}-race`,
        date: p.raceDate,
        type: 'race',
        km: Math.round(km * 10) / 10,
        desc: p.targetSec && pc ? `목표 페이스 ${fmtPace(pc.race)}/km — 초반 오버페이스 주의` : '즐겁게 완주하세요!',
      });
    }
    sessions.sort((a, b) => a.date.localeCompare(b.date));
    // 주간 거리는 훈련만 합산 (대회 거리는 제외)
    const trainKm = sessions.filter((x) => x.type !== 'race').reduce((s, x) => s + x.km, 0);
    weeks.push({ no, start, phase, km: Math.round(trainKm), sessions });
  }
  return weeks;
}

export const currentWeekIndex = (weeks: Week[]) => {
  const today = todayKST();
  const i = weeks.findIndex((w) => today >= w.start && today <= addDays(w.start, 6));
  return i >= 0 ? i : today < (weeks[0]?.start ?? '') ? 0 : weeks.length - 1;
};
