// 대회 당일 모드: 관심 대회(또는 훈련 계획 대회)가 내일·오늘이면 홈 화면 맨 위에
// 출발 카운트다운, 시간대별 날씨, 준비물 체크, 기록 조회를 모아 보여 준다.
import { type Race, racesFor } from '@/data/races';
import { daysUntil } from '@/lib/date';
import type { Plan } from '@/lib/plan';
import { createStore } from '@/lib/store';

export const CHECKLIST: { id: string; label: string }[] = [
  { id: 'bib', label: '배번표·옷핀 (또는 레이스 벨트)' },
  { id: 'chip', label: '기록 칩 (신발 부착형이면 끈에 단단히)' },
  { id: 'shoes', label: '러닝화·러닝 양말' },
  { id: 'wear', label: '날씨에 맞춘 대회복' },
  { id: 'gel', label: '에너지젤·소금 (하프·풀코스)' },
  { id: 'watch', label: '시계·휴대폰 충전' },
  { id: 'skin', label: '바세린·밴드 (쓸림 방지)' },
  { id: 'sun', label: '모자·선글라스·선크림' },
  { id: 'warm', label: '출발 전 입을 겉옷·버릴 비닐 우의' },
  { id: 'bag', label: '물품 보관 가방·갈아입을 옷·수건' },
  { id: 'card', label: '교통카드·신분증·현금 조금' },
];

export const START_CHOICES = ['07:00', '07:30', '08:00', '08:30', '09:00', '09:30', '10:00'];
export const DEFAULT_START = '08:00';

// 대회별 준비물 체크와 출발 시각 (대회 id 기준, 기기에 저장)
export const checkStore = createStore<Record<string, string[]>>('raceDay:check:v1', {});
export const startStore = createStore<Record<string, string>>('raceDay:start:v1', {});

export function toggleCheck(raceId: string, item: string) {
  checkStore.update((m) => {
    const cur = m[raceId] ?? [];
    return { ...m, [raceId]: cur.includes(item) ? cur.filter((x) => x !== item) : [...cur, item] };
  });
}

export function setStart(raceId: string, hm: string) {
  startStore.update((m) => ({ ...m, [raceId]: hm }));
}

/** 출발 시각(한국 시간) → 밀리초 */
export const startTime = (date: string, hm: string) => new Date(`${date}T${hm}:00+09:00`).getTime();

export interface RaceDayTarget {
  race: Race;
  days: 0 | 1; // 1 = 내일, 0 = 오늘
  real: boolean; // 대회 목록에 있는 대회인지 (직접 입력한 훈련 계획 대회면 false)
}

/** 내일·오늘 열리는 관심 대회(또는 훈련 계획 대회) 중 가장 가까운 것 */
export function raceDayTarget(favorites: Set<string>, plan: Plan | null): RaceDayTarget | null {
  const ids = new Set(favorites);
  if (plan?.raceId) ids.add(plan.raceId);
  const list: RaceDayTarget[] = [];
  for (const r of racesFor('dom')) {
    const n = daysUntil(r.date);
    if (ids.has(r.id) && !r.cancelled && (n === 0 || n === 1)) list.push({ race: r, days: n, real: true });
  }
  if (plan && !plan.raceId) {
    const n = daysUntil(plan.raceDate);
    if (n === 0 || n === 1)
      list.push({
        race: { id: `plan-${plan.raceDate}`, kind: 'dom', date: plan.raceDate, name: plan.raceName, dist: '', tags: [] },
        days: n,
        real: false,
      });
  }
  list.sort((a, b) => a.days - b.days);
  return list[0] ?? null;
}
