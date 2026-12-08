// 관심 대회 알림: 접수 시작·마감, 대회 전날 알림을 휴대폰에 미리 예약해 둔다.
// 백그라운드 작업 없이 운영체제 예약 알림만 쓰므로 배터리·성능 부담이 거의 없다.
// 관심 대회나 대회 데이터가 바뀔 때마다 기존 예약을 지우고 다시 예약한다.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { findRace, type Race } from '@/data/races';
import { formatDate } from '@/lib/date';
import { addDays, createStore } from '@/lib/store';

export interface AlertSettings {
  on: boolean;
  regStart: boolean; // 접수 시작 전날 저녁 + 당일 아침
  regEnd: boolean; // 접수 마감 전날
  raceEve: boolean; // 대회 전날 (준비물)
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

/** 한 대회에 대해 예약할 알림 목록 */
export function plannedFor(race: Race, s: AlertSettings = alertSettings.get()): Planned[] {
  if (race.cancelled) return [];
  const list: Planned[] = [];
  const reg = race.kind === 'dom' ? race.registration : undefined;
  if (reg && s.regStart) {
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
  return `${formatDate(date)} ${kst.getUTCHours()}시`;
};
