// 관심 대회 알림: 접수 시작·마감, 대회 전날 알림을 휴대폰에 미리 예약해 둔다.
// 백그라운드 작업 없이 운영체제 예약 알림만 쓰므로 배터리·성능 부담이 거의 없다.
// 관심 대회나 대회 데이터가 바뀔 때마다 기존 예약을 지우고 다시 예약한다.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { findRace, type Race, todayKST } from '@/data/races';
import { daysUntil, formatDate, registrationStatus } from '@/lib/date';
import { addDays, createStore } from '@/lib/store';

export interface AlertSettings {
  on: boolean;
  regStart: boolean; // 접수 시작 전날 저녁 + 당일 아침
  regEnd: boolean; // 접수 마감 전날
  raceEve: boolean; // 대회 전날 (준비물)
  regExact?: boolean; // 접수 시작 10분 전·정각 (시각을 아는 대회만, 없으면 켜짐)
}

// 접수 시작 시각: 사용자가 정한 시각(대회 id → 'HH:MM')이 데이터에 적힌 시각보다 우선
export const regTimeStore = createStore<Record<string, string>>('regTimes:v1', {});
export const isTime = (t?: string): t is string => !!t && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);

/** '930', '9:30', '09시 30분' → '09:30' (알아볼 수 없으면 undefined) */
export function normTime(input: string): string | undefined {
  const d = input.replace(/[^0-9]/g, '');
  const hm = d.length <= 2 ? `${d.padStart(2, '0')}:00` : `${d.slice(0, -2).padStart(2, '0')}:${d.slice(-2)}`;
  return isTime(hm) ? hm : undefined;
}

export function regTimeOf(race: Race): string | undefined {
  const t = regTimeStore.get()[race.id] ?? race.registration?.time;
  return isTime(t) ? t : undefined;
}

export function setRegTime(id: string, time?: string) {
  regTimeStore.update((m) => {
    const next = { ...m };
    if (time) next[id] = time;
    else delete next[id];
    return next;
  });
}

export const alertSettings = createStore<AlertSettings>('raceAlerts:v1', {
  on: true,
  regStart: true,
  regEnd: true,
  raceEve: true,
});

const CHANNEL = 'races';
const MAX = 60;

interface Planned {
  id: string;
  at: Date;
  title: string;
  body: string;
  raceId: string;
}

const at = (date: string, hour: number) => new Date(`${date}T${String(hour).padStart(2, '0')}:00:00+09:00`);
const atHM = (date: string, hm: string, minusMin = 0) => new Date(new Date(`${date}T${hm}:00+09:00`).getTime() - minusMin * 60e3);

/** 한 대회에 대해 예약할 알림 목록 */
export function plannedFor(race: Race, s: AlertSettings = alertSettings.get()): Planned[] {
  if (race.cancelled) return [];
  const list: Planned[] = [];
  const reg = race.kind === 'dom' ? race.registration : undefined;
  const time = reg && s.regExact !== false ? regTimeOf(race) : undefined;
  if (reg && s.regStart && time) {
    // 접수 시각을 알면: 전날 저녁 예고 → 10분 전 → 정각
    list.push({
      id: `race:${race.id}:pre`,
      at: at(addDays(reg.start, -1), 20),
      title: `내일 ${time} 접수 시작`,
      body: `${race.name} 접수가 내일(${formatDate(reg.start)}) ${time}에 열려요. 10분 전에 다시 알려 드릴게요.`,
      raceId: race.id,
    });
    list.push({
      id: `race:${race.id}:t10`,
      at: atHM(reg.start, time, 10),
      title: '10분 뒤 접수 시작',
      body: `${race.name} 접수가 ${time}에 열려요. 접수 페이지에 미리 들어가 로그인해 두세요.`,
      raceId: race.id,
    });
    list.push({
      id: `race:${race.id}:t0`,
      at: atHM(reg.start, time),
      title: '지금 접수 시작!',
      body: `${race.name} 접수가 열렸어요. 인기 대회는 몇 분 만에 마감될 수 있어요.`,
      raceId: race.id,
    });
  } else if (reg && s.regStart) {
    list.push({
      id: `race:${race.id}:pre`,
      at: at(addDays(reg.start, -1), 20),
      title: '내일 접수 시작',
      body: `${race.name} 접수가 내일(${formatDate(reg.start)}) 시작돼요. 인기 대회는 금방 마감돼요.`,
      raceId: race.id,
    });
    list.push({
      id: `race:${race.id}:start`,
      at: at(reg.start, 9),
      title: '오늘 접수 시작',
      body: `${race.name} 접수가 오늘 시작됐어요.`,
      raceId: race.id,
    });
  }
  if (reg && s.regEnd && reg.end !== reg.start) {
    list.push({
      id: `race:${race.id}:end`,
      at: at(addDays(reg.end, -1), 20),
      title: '내일 접수 마감',
      body: `${race.name} 접수가 내일(${formatDate(reg.end)}) 마감돼요. 신청하셨나요?`,
      raceId: race.id,
    });
  }
  if (s.raceEve) {
    list.push({
      id: `race:${race.id}:eve`,
      at: at(addDays(race.date, -1), 19),
      title: '내일 대회예요',
      body: `${race.name} — 배번·칩, 옷, 에너지젤을 챙기고 일찍 주무세요. 날씨는 앱에서 확인하세요.`,
      raceId: race.id,
    });
  }
  const now = Date.now() + 60e3;
  return list.filter((p) => p.at.getTime() > now);
}

/** 앞으로 울릴 알림 (가까운 순) */
export function upcomingAlerts(ids: Iterable<string>): Planned[] {
  const s = alertSettings.get();
  if (!s.on) return [];
  const all: Planned[] = [];
  for (const id of ids) {
    const r = findRace(id);
    if (r) all.push(...plannedFor(r, s));
  }
  return all.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, MAX);
}

export async function alertPermission(ask: boolean): Promise<boolean> {
  if (Platform.OS === 'web') return false; // 웹앱은 휴대폰 알림 미지원
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: '대회 접수·일정 알림',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted' && ask) status = (await Notifications.requestPermissionsAsync()).status;
    return status === 'granted';
  } catch {
    return false;
  }
}

async function resync(ids: string[]): Promise<number> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const n of scheduled) {
      if (n.identifier.startsWith('race:')) await Notifications.cancelScheduledNotificationAsync(n.identifier);
    }
    if (!alertSettings.get().on) return 0;
    if (!(await alertPermission(false))) return -1;
    const list = upcomingAlerts(ids);
    for (const p of list) {
      await Notifications.scheduleNotificationAsync({
        identifier: p.id,
        content: { title: p.title, body: p.body, data: { raceId: p.raceId } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.at, channelId: CHANNEL },
      });
    }
    return list.length;
  } catch {
    return 0;
  }
}

// 여러 번 불려도 순서대로 한 번씩, 항상 가장 최근 관심 대회 목록으로 예약한다
let latestIds: string[] = [];
let chain: Promise<number> = Promise.resolve(0);

/** 기존 대회 알림을 지우고 다시 예약. 반환: 예약한 개수 (권한 없으면 -1) */
export function syncRaceAlerts(favoriteIds: Iterable<string>): Promise<number> {
  latestIds = [...favoriteIds];
  chain = chain.then(() => resync(latestIds), () => resync(latestIds));
  return chain;
}

export const fmtAlertTime = (d: Date) => {
  const kst = new Date(d.getTime() + 9 * 3600e3);
  const date = kst.toISOString().slice(0, 10);
  const min = kst.getUTCMinutes();
  return `${formatDate(date)} ${kst.getUTCHours()}시${min ? ` ${min}분` : ''}`;
};

// ---- 추가 접수 감지: 마감됐던 관심 대회의 접수 기간이 새로 늘어나면 알린다 ----
// 앱을 열 때·새 일정을 받을 때 확인한다 (백그라운드 작업 없음).
interface RegSnap {
  end: string;
  closed: boolean;
}
const snapStore = createStore<Record<string, RegSnap>>('regSnap:v1', {});
/** 추가 접수가 열린 관심 대회 (대회 id → 발견한 날짜) */
export const reopenStore = createStore<Record<string, string>>('regReopen:v1', {});

/** 추가 접수가 최근(7일 안)에 열렸고 아직 접수 중인지 */
export function isReopened(race: Race, found = reopenStore.get()[race.id]): boolean {
  const reg = race.registration;
  return !!found && !!reg && daysUntil(found) >= -7 && registrationStatus(reg).kind !== 'closed';
}

/** 마감됐다가 다시 열린 관심 대회를 찾아 알림을 보낸다. 반환: 새로 열린 대회 */
export async function checkReopened(favoriteIds: Iterable<string>): Promise<Race[]> {
  const prev = snapStore.get();
  const next: Record<string, RegSnap> = {};
  const opened: Race[] = [];
  for (const id of favoriteIds) {
    const r = findRace(id);
    const reg = r?.kind === 'dom' && !r.cancelled ? r.registration : undefined;
    if (!r || !reg) {
      if (prev[id]) next[id] = prev[id];
      continue;
    }
    const closed = registrationStatus(reg).kind === 'closed';
    const p = prev[id];
    if (p?.closed && !closed && reg.end > p.end && daysUntil(r.date) >= 0) opened.push(r);
    next[id] = { end: reg.end, closed };
  }
  snapStore.set(next);
  if (!opened.length) return opened;

  const today = todayKST();
  reopenStore.update((m) => {
    const n = { ...m };
    for (const r of opened) n[r.id] = today;
    return n;
  });
  const s = alertSettings.get();
  if (Platform.OS === 'web' || !s.on || !s.regStart) return opened;
  try {
    if (!(await alertPermission(false))) return opened;
    for (const r of opened) {
      await Notifications.scheduleNotificationAsync({
        identifier: `reopen:${r.id}`,
        content: {
          title: '추가 접수가 열렸어요',
          body: `${r.name} 접수가 다시 열렸어요 (~${formatDate(r.registration!.end)}). 서두르세요!`,
          data: { raceId: r.id },
        },
        trigger: { channelId: CHANNEL },
      });
    }
  } catch {
    // 알림을 못 보내도 홈·대회 화면에 '추가 접수' 표시는 남는다
  }
  return opened;
}
