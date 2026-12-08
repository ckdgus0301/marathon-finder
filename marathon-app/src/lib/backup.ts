// 백업·기기 이전: 관심 대회·기록·훈련 계획·알림 설정을 파일 하나(JSON)로 내보내고 다시 불러온다.
// 파일은 사용자가 고른 곳(카카오톡 나와의 채팅·드라이브·파일 앱 등)에만 저장되고, 앱이 어디로 보내지 않는다.
import { todayKST } from '@/data/races';
import { getFavorites, setFavorites } from '@/lib/favorites';
import { doneStore, type Plan, planStore } from '@/lib/plan';
import { type AlertSettings, alertSettings, regTimeStore } from '@/lib/raceAlerts';
import { checkStore, startStore } from '@/lib/raceDay';
import { recordStore, type RunRecord } from '@/lib/records';

const APP = '42.195';

export interface BackupData {
  favorites?: string[];
  records?: RunRecord[];
  plan?: Plan | null;
  planDone?: string[];
  alerts?: AlertSettings;
  regTimes?: Record<string, string>;
  raceDayChecks?: Record<string, string[]>;
  raceDayStarts?: Record<string, string>;
}

export interface Backup {
  app: typeof APP;
  kind: 'backup';
  v: 1;
  at: string; // 만든 날짜 (한국 시간 YYYY-MM-DD)
  data: BackupData;
}

export function makeBackup(): Backup {
  return {
    app: APP,
    kind: 'backup',
    v: 1,
    at: todayKST(),
    data: {
      favorites: getFavorites(),
      records: recordStore.get(),
      plan: planStore.get(),
      planDone: doneStore.get(),
      alerts: alertSettings.get(),
      regTimes: regTimeStore.get(),
      raceDayChecks: checkStore.get(),
      raceDayStarts: startStore.get(),
    },
  };
}

export const backupFileName = (b: Backup) => `42195-backup-${b.at}.json`;

// ---- 불러오기: 형식이 맞는 값만 골라 쓴다 ----
type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x);
const strArr = (x: unknown): string[] | undefined =>
  Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string') : undefined;
const strMap = (x: unknown): Record<string, string> | undefined =>
  isObj(x) ? Object.fromEntries(Object.entries(x).filter((e): e is [string, string] => typeof e[1] === 'string')) : undefined;
const isDate = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);

function isRecord(r: unknown): r is RunRecord {
  return isObj(r) && typeof r.id === 'string' && isDate(r.date) && typeof r.name === 'string' && typeof r.dist === 'string' && typeof r.sec === 'number';
}

function isPlan(p: unknown): p is Plan {
  return isObj(p) && typeof p.raceName === 'string' && isDate(p.raceDate) && typeof p.dist === 'string' && typeof p.level === 'string' && typeof p.days === 'number';
}

/** 파일 내용 → 백업 (42.195 백업 파일이 아니면 null) */
export function parseBackup(text: string): Backup | null {
  let j: unknown;
  try {
    j = JSON.parse(text.replace(/^﻿/, ''));
  } catch {
    return null;
  }
  if (!isObj(j) || j.app !== APP || j.kind !== 'backup' || !isObj(j.data)) return null;
  const d = j.data;
  return {
    app: APP,
    kind: 'backup',
    v: 1,
    at: typeof j.at === 'string' ? j.at.slice(0, 10) : '',
    data: {
      favorites: strArr(d.favorites),
      records: Array.isArray(d.records) ? d.records.filter(isRecord) : undefined,
      plan: isPlan(d.plan) ? d.plan : null,
      planDone: strArr(d.planDone),
      alerts: isObj(d.alerts) && typeof d.alerts.on === 'boolean' ? (d.alerts as unknown as AlertSettings) : undefined,
      regTimes: strMap(d.regTimes),
      raceDayChecks: isObj(d.raceDayChecks)
        ? Object.fromEntries(Object.entries(d.raceDayChecks).map(([k, v]) => [k, strArr(v) ?? []]))
        : undefined,
      raceDayStarts: strMap(d.raceDayStarts),
    },
  };
}

/** 백업에 든 내용 한 줄 요약 */
export function describeBackup(b: Backup): string {
  const d = b.data;
  return [
    `관심 대회 ${d.favorites?.length ?? 0}개`,
    `기록 ${d.records?.length ?? 0}개`,
    d.plan ? `훈련 계획(${d.plan.raceName})` : '훈련 계획 없음',
  ].join(' · ');
}

/** 지금 기기 내용에 백업을 합친다: 관심 대회·기록은 합치고(같은 기록은 백업 내용으로), 훈련 계획은 백업 것으로 바꾼다 */
export function applyBackup(b: Backup) {
  const d = b.data;
  if (d.favorites) setFavorites(new Set([...getFavorites(), ...d.favorites]));
  if (d.records) {
    const byId = new Map(recordStore.get().map((r) => [r.id, r]));
    for (const r of d.records) byId.set(r.id, r);
    recordStore.set([...byId.values()].sort((x, y) => y.date.localeCompare(x.date)));
  }
  if (d.plan) {
    planStore.set(d.plan);
    doneStore.set(d.planDone ?? []);
  }
  if (d.alerts) alertSettings.set({ ...alertSettings.get(), ...d.alerts });
  if (d.regTimes) regTimeStore.set({ ...regTimeStore.get(), ...d.regTimes });
  if (d.raceDayChecks) checkStore.set({ ...checkStore.get(), ...d.raceDayChecks });
  if (d.raceDayStarts) startStore.set({ ...startStore.get(), ...d.raceDayStarts });
}
