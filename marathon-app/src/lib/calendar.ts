// 캘린더에 추가: 구글 캘린더 '일정 만들기' 화면을 연다 (권한·추가 모듈 필요 없음).
import { Linking } from 'react-native';
import { addDays } from '@/lib/store';

const ymd = (date: string) => date.replaceAll('-', '');

export function calendarUrl(o: { title: string; date: string; endDate?: string; details?: string; location?: string }) {
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: o.title,
    dates: `${ymd(o.date)}/${ymd(addDays(o.endDate ?? o.date, 1))}`,
    ctz: 'Asia/Seoul',
  });
  if (o.details) q.set('details', o.details);
  if (o.location) q.set('location', o.location);
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

export const addToCalendar = (o: Parameters<typeof calendarUrl>[0]) => Linking.openURL(calendarUrl(o));
