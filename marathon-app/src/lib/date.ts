const DAY_MS = 86_400_000;
export const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

function todayMidnightKST(): number {
  const kst = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  return new Date(`${kst}T00:00:00`).getTime();
}

/** 오늘(한국 시간) 기준 남은 일수 (오늘=0, 지난 날짜는 음수) */
export function daysUntil(date: string): number {
  return Math.round((new Date(`${date}T00:00:00`).getTime() - todayMidnightKST()) / DAY_MS);
}

export function ddayLabel(date: string): string {
  const n = daysUntil(date);
  return n === 0 ? '오늘' : n > 0 ? `D-${n}` : '종료';
}

/** 2027-03-21 → 3월 21일 (일) / withYear 면 2027년 3월 21일 (일) */
export function formatDate(date: string, withYear = false): string {
  const d = new Date(`${date}T00:00:00`);
  const md = `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAYS[d.getDay()]})`;
  return withYear ? `${d.getFullYear()}년 ${md}` : md;
}

export function monthLabel(ym: string): string {
  return `${ym.slice(0, 4)}년 ${Number(ym.slice(5))}월`;
}

export type RegistrationStatus =
  | { kind: 'before'; daysLeft: number }
  | { kind: 'open'; daysLeft: number }
  | { kind: 'urgent'; daysLeft: number }
  | { kind: 'closed' };

/** 접수 상태: 접수 전 / 접수중 / 마감 임박(3일 이내) / 마감 */
export function registrationStatus(reg: { start: string; end: string }): RegistrationStatus {
  const toStart = daysUntil(reg.start);
  if (toStart > 0) return { kind: 'before', daysLeft: toStart };
  const left = daysUntil(reg.end);
  if (left < 0) return { kind: 'closed' };
  if (left <= 3) return { kind: 'urgent', daysLeft: left };
  return { kind: 'open', daysLeft: left };
}

export function statusLabel(s: RegistrationStatus): string {
  switch (s.kind) {
    case 'before':
      return `접수 시작 D-${s.daysLeft}`;
    case 'open':
      return `접수중 · 마감 D-${s.daysLeft}`;
    case 'urgent':
      return s.daysLeft === 0 ? '오늘 접수 마감' : `마감 임박 D-${s.daysLeft}`;
    case 'closed':
      return '접수 마감';
  }
}

/** 2026-12-05 → 26.12.05 (토) */
export function shortDate(date: string, withWeekday = true): string {
  const d = new Date(`${date}T00:00:00`);
  const s = `${date.slice(2, 4)}.${date.slice(5, 7)}.${date.slice(8, 10)}`;
  return withWeekday ? `${s} (${WEEKDAYS[d.getDay()]})` : s;
}

/** 카드 아래쪽 접수 상태 짧은 이름 */
export const STATUS_SHORT: Record<RegistrationStatus['kind'], string> = {
  before: '접수예정',
  open: '접수중',
  urgent: '마감임박',
  closed: '접수마감',
};
