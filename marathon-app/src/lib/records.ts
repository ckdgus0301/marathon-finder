// 내 대회 기록장: 완주 기록을 기기에 저장하고 종목별 최고 기록(PB)을 계산한다.
import { createStore, newId } from '@/lib/store';

export type RecDist = 'full' | 'half' | '10k' | '5k' | 'etc';

export const REC_DISTS: [RecDist, string, number][] = [
  ['full', '풀', 42.195],
  ['half', '하프', 21.0975],
  ['10k', '10km', 10],
  ['5k', '5km', 5],
  ['etc', '기타', 0],
];
export const recDistLabel = (d: RecDist) => REC_DISTS.find((x) => x[0] === d)?.[1] ?? '기타';
export const recDistKm = (d: RecDist, km?: number) => (d === 'etc' ? km ?? 0 : REC_DISTS.find((x) => x[0] === d)![2]);

export interface RunRecord {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  dist: RecDist;
  km?: number; // 기타 종목 거리
  sec: number; // 완주 시간(초)
  raceId?: string;
  memo?: string;
  region?: string; // 국내 시도 또는 '해외' (결산 완주 지도용)
}

export const recordStore = createStore<RunRecord[]>('records:v1', []);

export function saveRecord(r: Omit<RunRecord, 'id'> & { id?: string }) {
  const rec: RunRecord = { ...r, id: r.id ?? newId() };
  recordStore.update((list) =>
    [...list.filter((x) => x.id !== rec.id), rec].sort((a, b) => b.date.localeCompare(a.date)),
  );
  return rec.id;
}

export function deleteRecord(id: string) {
  recordStore.update((list) => list.filter((x) => x.id !== id));
}

/** 종목별 최고 기록 */
export function personalBests(list: RunRecord[]): Partial<Record<RecDist, RunRecord>> {
  const best: Partial<Record<RecDist, RunRecord>> = {};
  for (const r of list) {
    if (r.dist === 'etc' || !r.sec) continue;
    const b = best[r.dist];
    if (!b || r.sec < b.sec) best[r.dist] = r;
  }
  return best;
}

export const isPB = (r: RunRecord, list: RunRecord[]) => personalBests(list)[r.dist]?.id === r.id;
