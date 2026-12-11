// 가격 자료: 공개 저장소의 prices.json(매일 아침 갱신)을 받아 휴대폰에 저장한다.
// 못 받으면 저장본 → 앱에 들어 있는 기본 자료 순으로 쓴다.
import Storage from 'expo-sqlite/kv-store';
import bundledJson from './prices.json';

const bundled = bundledJson as unknown as Prices;

export const DATA_URL = 'https://raw.githubusercontent.com/ckdgus0301/marathon-finder-data/main/lpg/prices.json';

export type Station = [name: string, brand: string, addr: string, lat: number, lon: number];
export type Prices = {
  updated: string;
  fuel_updated: Record<string, string>;
  areas: [code: string, sido: string, sgg: string][];
  stations: Record<string, Station>;
  prices: Record<string, Record<string, [id: string, price: number][]>>;
};

export const FUEL = 'K015';

function valid(d: unknown): d is Prices {
  const p = d as Prices;
  return !!p && Array.isArray(p.areas) && !!p.stations && !!p.prices?.[FUEL];
}

export function loadLocal(): Prices {
  try {
    const t = Storage.getItemSync('prices');
    if (t) {
      const d = JSON.parse(t);
      if (valid(d) && d.updated >= bundled.updated) return d;
    }
  } catch {
    // 저장본이 깨졌으면 기본 자료 사용
  }
  return bundled;
}

/** 새 자료를 받아 저장한다. 실패하면 null */
export async function fetchRemote(): Promise<Prices | null> {
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 15000);
    const r = await fetch(`${DATA_URL}?t=${Date.now()}`, { signal: ctl.signal, cache: 'no-store' });
    clearTimeout(timer);
    if (!r.ok) return null;
    const t = await r.text();
    const d = JSON.parse(t);
    if (!valid(d)) return null;
    Storage.setItemSync('prices', t);
    return d;
  } catch {
    return null;
  }
}

export function km(a: number, b: number, c: number, d: number) {
  const R = 6371, r = Math.PI / 180, x = (c - a) * r, y = (d - b) * r;
  const h = Math.sin(x / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(y / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** 충전소별 가격 (여러 지역 목록에 겹치면 낮은 값) */
export function priceIndex(d: Prices): Map<string, number> {
  const m = new Map<string, number>();
  for (const list of Object.values(d.prices[FUEL] ?? {}))
    for (const [id, p] of list) if (!m.has(id) || p < m.get(id)!) m.set(id, p);
  return m;
}

export const isHighway = (s: Station) => s[0].includes('한국도로공사') || s[2].includes('고속도로');

export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

// 지역별 최저가 기록: 자료 날짜가 바뀔 때마다 직전 최저가를 남겨 '지난번보다 ○원' 표시에 쓴다
type Hist = Record<string, { d: string; p: number; pd?: string; pp?: number }>;
export function priceChange(code: string, updated: string, min: number): { diff: number; since: string } | null {
  let h: Hist = {};
  try {
    h = JSON.parse(Storage.getItemSync('hist') ?? '{}');
  } catch {
    h = {};
  }
  const day = updated.slice(0, 10);
  const cur = h[code];
  if (!cur) h[code] = { d: day, p: min };
  else if (cur.d !== day) h[code] = { d: day, p: min, pd: cur.d, pp: cur.p };
  else h[code] = { ...cur, p: min };
  try {
    Storage.setItemSync('hist', JSON.stringify(h));
  } catch {
    // 저장 실패는 무시
  }
  const e = h[code];
  return e.pp != null && e.pd ? { diff: min - e.pp, since: e.pd } : null;
}

export function getSetting<T>(key: string, def: T): T {
  try {
    const t = Storage.getItemSync(`set:${key}`);
    return t == null ? def : (JSON.parse(t) as T);
  } catch {
    return def;
  }
}
export function setSetting(key: string, v: unknown) {
  try {
    Storage.setItemSync(`set:${key}`, JSON.stringify(v));
  } catch {
    // 무시
  }
}
