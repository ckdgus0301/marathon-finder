// 러닝 결산: 한 해 동안 기록장에 남긴 완주 기록으로 통계·최고 기록 경신·완주 지도를 만든다.
import { findRaceLoose, REGIONS } from '@/data/races';
import { recDistKm, recDistLabel, type RecDist, type RunRecord } from '@/lib/records';

export interface PbEvent {
  rec: RunRecord;
  prevSec?: number; // 없으면 그 종목 첫 완주
}

export interface YearStats {
  year: string;
  list: RunRecord[]; // 그 해 기록 (날짜순)
  count: number;
  km: number;
  sec: number;
  pace: number; // 평균 초/km
  byDist: { dist: RecDist; label: string; n: number }[];
  pbs: { dist: RecDist; rec: RunRecord; cut?: number }[]; // 종목별 그 해 최고 기록 경신 (cut: 줄인 시간, 없으면 첫 완주)
  regions: Record<string, number>;
  overseas: number;
  unknown: number;
  months: number[]; // 1~12월 완주 수
  longest?: RunRecord;
  fastest?: { rec: RunRecord; pace: number };
}

const ORDER: RecDist[] = ['full', 'half', '10k', '5k', 'etc'];

/** 기록의 지역: 직접 고른 지역 → 대회 데이터의 시도 → 해외 대회면 '해외' */
export function recordRegion(r: RunRecord): string | undefined {
  if (r.region) return r.region;
  const race = findRaceLoose(r.raceId, r.name, r.date);
  if (!race) return undefined;
  return race.kind === 'ovs' ? '해외' : race.region;
}

/** 기록이 있는 해 (최근 순) */
export const recordYears = (all: RunRecord[]) => [...new Set(all.map((r) => r.date.slice(0, 4)))].sort().reverse();

export function yearStats(all: RunRecord[], year: string): YearStats {
  const list = all.filter((r) => r.date.startsWith(year)).sort((a, b) => a.date.localeCompare(b.date));
  let km = 0;
  let sec = 0;
  let paceKm = 0;
  let paceSec = 0;
  let overseas = 0;
  let unknown = 0;
  let longest: RunRecord | undefined;
  let fastest: { rec: RunRecord; pace: number } | undefined;
  const months = Array<number>(12).fill(0);
  const regions: Record<string, number> = {};
  const distN: Partial<Record<RecDist, number>> = {};
  for (const r of list) {
    const d = recDistKm(r.dist, r.km);
    km += d;
    sec += r.sec;
    if (d > 0 && r.sec > 0) {
      paceKm += d;
      paceSec += r.sec;
      const p = r.sec / d;
      if (d >= 5 && (!fastest || p < fastest.pace)) fastest = { rec: r, pace: p };
    }
    if (!longest || d > recDistKm(longest.dist, longest.km)) longest = r;
    months[Number(r.date.slice(5, 7)) - 1]++;
    distN[r.dist] = (distN[r.dist] ?? 0) + 1;
    const reg = recordRegion(r);
    if (reg === '해외') overseas++;
    else if (reg && REGIONS.includes(reg)) regions[reg] = (regions[reg] ?? 0) + 1;
    else unknown++;
  }

  // 최고 기록 경신: 모든 기록을 날짜순으로 보며 그때까지의 최고 기록보다 빠르면 경신
  const best: Partial<Record<RecDist, number>> = {};
  const byDist = new Map<RecDist, { first: PbEvent; last: PbEvent }>();
  for (const r of all.slice().sort((a, b) => a.date.localeCompare(b.date))) {
    if (r.dist === 'etc' || !r.sec) continue;
    const prev = best[r.dist];
    if (prev !== undefined && r.sec >= prev) continue;
    best[r.dist] = r.sec;
    if (!r.date.startsWith(year)) continue;
    const e: PbEvent = { rec: r, prevSec: prev };
    const x = byDist.get(r.dist);
    if (x) x.last = e;
    else byDist.set(r.dist, { first: e, last: e });
  }
  const pbs = ORDER.filter((d) => byDist.has(d)).map((d) => {
    const { first, last } = byDist.get(d)!;
    return { dist: d, rec: last.rec, cut: first.prevSec !== undefined ? first.prevSec - last.rec.sec : undefined };
  });

  return {
    year,
    list,
    count: list.length,
    km: Math.round(km * 10) / 10,
    sec,
    pace: paceKm ? paceSec / paceKm : 0,
    byDist: ORDER.filter((d) => distN[d]).map((d) => ({ dist: d, label: recDistLabel(d), n: distN[d]! })),
    pbs,
    regions,
    overseas,
    unknown,
    months,
    longest,
    fastest,
  };
}

/** 13시간 5분 */
export function fmtHours(sec: number): string {
  const m = Math.round(sec / 60);
  const h = Math.floor(m / 60);
  return h ? `${h}시간 ${m % 60}분` : `${m}분`;
}
