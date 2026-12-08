// 대회 당일 날씨 예보 (Open-Meteo, 무료·키 없음, 최대 16일 앞까지)
// 대회 상세를 열 때만 받아 오고 3시간 동안 기억해 두므로 데이터·배터리 부담이 적다.
import { useEffect, useState } from 'react';
import type { Race } from '@/data/races';
import { daysUntil } from '@/lib/date';

export const FORECAST_DAYS = 16;

// 상세 장소 좌표가 없을 때 쓰는 시도 대표 좌표
const REGION_GEO: Record<string, [number, number]> = {
  서울: [37.5665, 126.978], 경기: [37.2752, 127.0095], 인천: [37.4563, 126.7052], 강원: [37.8813, 127.7298],
  충북: [36.6424, 127.489], 충남: [36.6588, 126.6728], 대전: [36.3504, 127.3845], 세종: [36.48, 127.289],
  전북: [35.8242, 127.148], 전남: [34.8161, 126.4629], 광주: [35.1595, 126.8526], 경북: [36.576, 128.5056],
  경남: [35.2383, 128.6925], 대구: [35.8714, 128.6014], 울산: [35.5384, 129.3114], 부산: [35.1796, 129.0756],
  제주: [33.4996, 126.5312],
};

export function raceGeo(race: Race): { lat: number; lng: number; exact: boolean } | null {
  if (race.geo) return { ...race.geo, exact: true };
  const g = race.region ? REGION_GEO[race.region] : undefined;
  return g ? { lat: g[0], lng: g[1], exact: false } : null;
}

export interface RaceWeather {
  text: string;
  icon: string; // Ionicons 이름
  tMin: number;
  tMax: number;
  feels: number; // 오전 8시 체감온도
  rain: number; // 강수확률 최대(%)
  wind: number; // 오전 최대 풍속(m/s)
  tip: string;
}

function describe(code: number): [string, string] {
  if (code === 0) return ['맑음', 'sunny'];
  if (code <= 2) return ['구름 조금', 'partly-sunny'];
  if (code === 3) return ['흐림', 'cloudy'];
  if (code <= 48) return ['안개', 'cloudy'];
  if (code <= 67 || (code >= 80 && code <= 82)) return ['비', 'rainy'];
  if (code <= 77 || code === 85 || code === 86) return ['눈', 'snow'];
  return ['뇌우', 'thunderstorm'];
}

/** 체감온도·비·바람으로 복장 팁 */
export function clothingTip(feels: number, rain: number, wind: number): string {
  let t: string;
  if (feels < 0) t = '긴팔+타이츠에 장갑·비니까지 챙기세요. 출발 전 버릴 우비나 비닐로 체온을 지키세요.';
  else if (feels < 8) t = '긴팔과 긴 타이츠(또는 반바지+종아리 토시), 얇은 장갑을 추천해요.';
  else if (feels < 15) t = '반팔에 암슬리브, 반바지 정도가 좋아요. 출발 전엔 겉옷을 걸치세요.';
  else if (feels < 21) t = '반팔·반바지가 가장 편한 날씨예요.';
  else t = '덥습니다. 가벼운 옷에 모자·선크림, 급수대마다 꼭 물을 드세요.';
  if (rain >= 60) t += ' 비 예보가 있어 모자와 얇은 방수 바람막이가 도움이 돼요.';
  if (wind >= 8) t += ' 바람이 강해 체감온도가 더 낮을 수 있어요.';
  return t;
}

const cache = new Map<string, { at: number; data: RaceWeather | null }>();

export async function fetchRaceWeather(race: Race): Promise<RaceWeather | null> {
  const geo = raceGeo(race);
  const n = daysUntil(race.date);
  if (!geo || n < 0 || n >= FORECAST_DAYS) return null;
  const key = `${geo.lat.toFixed(2)},${geo.lng.toFixed(2)},${race.date}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 3 * 3600e3) return hit.data;

  const q = new URLSearchParams({
    latitude: String(geo.lat),
    longitude: String(geo.lng),
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    hourly: 'apparent_temperature,wind_speed_10m',
    wind_speed_unit: 'ms',
    timezone: 'Asia/Seoul',
    start_date: race.date,
    end_date: race.date,
  });
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`, { signal: ctrl.signal });
    if (!res.ok) return null;
    const j = await res.json();
    const d = j.daily;
    const h = j.hourly;
    if (!d?.time?.length) return null;
    const morning = (h?.time as string[] | undefined)
      ?.map((t, i) => [Number(t.slice(11, 13)), i] as const)
      .filter(([hr]) => hr >= 7 && hr <= 11)
      .map(([, i]) => i) ?? [];
    const at8 = (h?.time as string[] | undefined)?.findIndex((t) => t.endsWith('08:00')) ?? -1;
    const feels = at8 >= 0 ? h.apparent_temperature[at8] : d.temperature_2m_min[0];
    const wind = morning.length ? Math.max(...morning.map((i) => h.wind_speed_10m[i] ?? 0)) : 0;
    const rain = d.precipitation_probability_max[0] ?? 0;
    const [text, icon] = describe(d.weather_code[0]);
    const data: RaceWeather = {
      text,
      icon,
      tMin: Math.round(d.temperature_2m_min[0]),
      tMax: Math.round(d.temperature_2m_max[0]),
      feels: Math.round(feels),
      rain: Math.round(rain),
      wind: Math.round(wind * 10) / 10,
      tip: clothingTip(feels, rain, wind),
    };
    cache.set(key, { at: Date.now(), data });
    return data;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** 화면용: 대회 날씨 (예보 범위 밖이면 null) */
export function useRaceWeather(race?: Race) {
  const [state, setState] = useState<{ loading: boolean; data: RaceWeather | null }>({ loading: false, data: null });
  const id = race?.id;
  useEffect(() => {
    if (!race) return;
    const n = daysUntil(race.date);
    if (n < 0 || n >= FORECAST_DAYS) {
      setState({ loading: false, data: null });
      return;
    }
    let alive = true;
    setState({ loading: true, data: null });
    fetchRaceWeather(race).then((data) => alive && setState({ loading: false, data }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return state;
}

// ---- 대회 당일 모드: 시간대별 날씨 (오전 5시 ~ 오후 2시) ----
export interface HourWeather {
  hour: number;
  temp: number;
  feels: number;
  rain: number; // 강수확률(%)
  wind: number; // m/s
  text: string;
  icon: string; // Ionicons 이름
}

const hourlyCache = new Map<string, { at: number; data: HourWeather[] | null }>();

export async function fetchRaceHourly(race: Race): Promise<HourWeather[] | null> {
  const geo = raceGeo(race);
  const n = daysUntil(race.date);
  if (!geo || n < 0 || n >= FORECAST_DAYS) return null;
  const key = `${geo.lat.toFixed(2)},${geo.lng.toFixed(2)},${race.date}`;
  const hit = hourlyCache.get(key);
  if (hit && Date.now() - hit.at < 3600e3) return hit.data;

  const q = new URLSearchParams({
    latitude: String(geo.lat),
    longitude: String(geo.lng),
    hourly: 'temperature_2m,apparent_temperature,precipitation_probability,weather_code,wind_speed_10m',
    wind_speed_unit: 'ms',
    timezone: 'Asia/Seoul',
    start_date: race.date,
    end_date: race.date,
  });
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`, { signal: ctrl.signal });
    if (!res.ok) return null;
    const h = (await res.json()).hourly;
    if (!h?.time?.length) return null;
    const data: HourWeather[] = (h.time as string[])
      .map((t, i) => {
        const [text, icon] = describe(h.weather_code[i] ?? 0);
        return {
          hour: Number(t.slice(11, 13)),
          temp: Math.round(h.temperature_2m[i]),
          feels: Math.round(h.apparent_temperature[i]),
          rain: Math.round(h.precipitation_probability[i] ?? 0),
          wind: Math.round((h.wind_speed_10m[i] ?? 0) * 10) / 10,
          text,
          icon,
        };
      })
      .filter((x) => x.hour >= 5 && x.hour <= 14);
    hourlyCache.set(key, { at: Date.now(), data });
    return data;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function useRaceHourly(race?: Race) {
  const [data, setData] = useState<HourWeather[] | null>(null);
  const id = race?.id;
  useEffect(() => {
    if (!race) return;
    let alive = true;
    fetchRaceHourly(race).then((d) => alive && setData(d));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return data;
}
