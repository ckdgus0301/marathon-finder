const DAY_MS = 86_400_000;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/** 오늘 기준 남은 일수 (오늘=0, 지난 날짜는 음수) */
export function daysUntil(date: string, today = new Date()): number {
  const base = new Date(today);
  base.setHours(0, 0, 0, 0);
  const target = new Date(`${date}T00:00:00`);
  return Math.round((target.getTime() - base.getTime()) / DAY_MS);
}

/** 2027-03-21 → 2027.03.21 (일) */
export function formatDate(date: string): string {
  const d = new Date(`${date}T00:00:00`);
  return `${date.replaceAll('-', '.')} (${WEEKDAYS[d.getDay()]})`;
}

export type RegistrationStatus =
  | { kind: 'closed' }
  | { kind: 'urgent'; daysLeft: number }
  | { kind: 'open'; daysLeft: number };

/** 접수 상태: 마감 / 7일 이내 임박 / 접수중 */
export function registrationStatus(registrationEnd: string): RegistrationStatus {
  const daysLeft = daysUntil(registrationEnd);
  if (daysLeft < 0) return { kind: 'closed' };
  if (daysLeft <= 7) return { kind: 'urgent', daysLeft };
  return { kind: 'open', daysLeft };
}

export function statusLabel(s: RegistrationStatus): string {
  if (s.kind === 'closed') return '접수 마감';
  return s.daysLeft === 0 ? '오늘 마감' : `접수 D-${s.daysLeft}`;
}
