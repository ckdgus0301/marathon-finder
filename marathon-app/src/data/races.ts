// 대회 데이터 타입과 불러오기.
// races.json 은 앱에 포함된 기본 데이터. 실행 중에는 lib/sync.ts 가 최신 데이터를 내려받아 교체한다.
import { useSyncExternalStore } from 'react';
import raw from './races.json';

export type Dist = 'full' | 'half' | '10k' | '5k' | 'etc';
export type Tab = 'dom' | 'ovs' | 'past';

export interface Timing {
  site: string;
  url: string;
}

export interface Race {
  id: string;
  kind: Tab;
  date: string; // YYYY-MM-DD
  name: string;
  dist: string; // 예: "풀 · 하프 · 10km"
  tags: Dist[];
  region?: string; // 국내 시도
  city?: string; // 해외 도시
  continent?: string;
  cancelled?: boolean;
  src?: string[];
  timing?: Timing[];
  // 상세 (있을 때만)
  location?: string;
  geo?: { lat: number; lng: number };
  organizer?: string;
  registration?: { start: string; end: string; time?: string }; // time: 접수 시작 시각 'HH:MM' (알 때만)
  fee?: string;
  homepage?: string;
  notes?: string;
  ref?: string;
  // 해외
  size?: string;
  sizeN?: number;
  major?: boolean;
  note?: string;
}

export interface Source {
  key: string;
  name: string;
  url: string;
}

export const DISTS: [Dist, string][] = [
  ['full', '풀'],
  ['half', '하프'],
  ['10k', '10km'],
  ['5k', '5km'],
  ['etc', '기타(트레일·울트라 등)'],
];
export const DIST_LABEL: Record<Dist, string> = {
  full: '풀',
  half: '하프',
  '10k': '10km',
  '5k': '5km',
  etc: '기타',
};

export const REGIONS = [
  '서울', '경기', '인천', '강원', '충북', '충남', '대전', '세종', '전북',
  '전남', '광주', '경북', '경남', '대구', '울산', '부산', '제주',
];

export const CONTINENTS = ['아시아', '유럽', '북미', '오세아니아', '남미', '아프리카', '기타'];
export const CONTINENT_ICON: Record<string, string> = {
  아시아: '🌏', 유럽: '🌍', 북미: '🌎', 오세아니아: '🌏', 남미: '🌎', 아프리카: '🌍', 기타: '🌐',
};
const CONTINENT_WORDS: Record<string, string> = {
  아시아: '중국 일본 대만 홍콩 마카오 싱가포르 태국 베트남 말레이시아 인도네시아 필리핀 인도 몽골 캄보디아 아랍에미리트 두바이 카타르 이스라엘 카자흐스탄 우즈베키스탄 네팔',
  유럽: '스페인 프랑스 영국 독일 네덜란드 이탈리아 포르투갈 스위스 오스트리아 벨기에 덴마크 스웨덴 노르웨이 핀란드 아일랜드 체코 폴란드 헝가리 그리스 러시아 크로아티아 슬로베니아 모나코 튀르키예 터키',
  북미: '미국 캐나다 멕시코 코스타리카 파나마',
  오세아니아: '호주 뉴질랜드 피지 괌 사이판',
  남미: '브라질 아르헨티나 칠레 페루 콜롬비아 우루과이 에콰도르',
  아프리카: '남아공 남아프리카 케냐 에티오피아 이집트 모로코 나이지리아 탄자니아',
};
function continentOf(city = '', name = ''): string {
  for (const s of [city, name])
    for (const [k, words] of Object.entries(CONTINENT_WORDS))
      if (words.split(' ').some((w) => s.includes(w))) return k;
  return '기타';
}

type RawEvent = Omit<Race, 'id' | 'kind' | 'tags'> & { tags?: string[]; size_n?: number };
export interface RawData {
  updated: string;
  sources: Source[];
  domestic: RawEvent[];
  past: RawEvent[];
  overseas: RawEvent[];
}

const slug = (s: string) => s.replace(/[^가-힣a-zA-Z0-9]/g, '');
function toRace(e: RawEvent, kind: Tab): Race {
  const { size_n, ...rest } = e;
  return {
    ...rest,
    kind,
    id: `${kind}-${e.date}-${slug(e.name)}`,
    tags: (e.tags ?? []) as Dist[],
    ...(kind === 'ovs' ? { continent: continentOf(e.city, e.name), sizeN: size_n } : {}),
  };
}

function uniqueById(list: Race[]): Race[] {
  const seen = new Map<string, Race>();
  for (const r of list) if (!seen.has(r.id)) seen.set(r.id, r);
  return [...seen.values()];
}

export function todayKST(): string {
  return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
}

// ---- 현재 데이터 (앱에 포함된 데이터로 시작해, 내려받은 최신 데이터로 교체) ----
interface Dataset {
  updated: string;
  sources: Source[];
  sourceName: Record<string, string>;
  domestic: Race[];
  past: Race[];
  overseas: Race[];
  all: Map<string, Race>;
}
let current: Dataset;
const listeners = new Set<() => void>();

function build(data: RawData): Dataset {
  const ds: Dataset = {
    updated: data.updated,
    sources: data.sources,
    sourceName: Object.fromEntries(data.sources.map((s) => [s.key, s.name])),
    domestic: uniqueById(data.domestic.map((e) => toRace(e, 'dom'))),
    past: uniqueById(data.past.map((e) => toRace(e, 'past'))),
    overseas: uniqueById(data.overseas.map((e) => toRace(e, 'ovs'))),
    all: new Map(),
  };
  const prev = current;
  current = ds;
  for (const t of ['dom', 'ovs', 'past'] as Tab[]) for (const r of racesFor(t)) ds.all.set(r.id, r);
  for (const r of [...ds.domestic, ...ds.overseas]) if (!ds.all.has(r.id)) ds.all.set(r.id, r);
  current = prev;
  return ds;
}

export const BUNDLED = raw as unknown as RawData;
current = build(BUNDLED);

/** 새 데이터로 교체하고 화면에 알린다 */
export function setRaceData(data: RawData) {
  current = build(data);
  listeners.forEach((l) => l());
}

/** 데이터가 바뀌면 다시 그리도록 구독 (반환값: 최종 갱신 시각) */
export function useRaceData(): string {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current.updated,
  );
}

export const getUpdated = () => current.updated;
export const getSources = () => current.sources;
export const sourceName = (key: string) => current.sourceName[key] ?? key;

/** 탭별 대회 목록 (국내·해외: 오늘 이후 / 지난 대회: 올해 끝난 국내 대회, 최근순) */
export function racesFor(tab: Tab): Race[] {
  const today = todayKST();
  // 데이터 순서를 믿지 않고 대회일 순으로 정렬 (해외 일정에 순서가 어긋난 대회가 섞여 있었음)
  const byDate = (a: Race, b: Race) => a.date.localeCompare(b.date);
  if (tab === 'dom') return current.domestic.filter((r) => r.date >= today).sort(byDate);
  if (tab === 'ovs') return current.overseas.filter((r) => r.date >= today).sort(byDate);
  const year = today.slice(0, 4);
  const byKey = new Map<string, Race>();
  for (const r of [...current.past, ...current.domestic.map((d) => ({ ...d, kind: 'past' as const }))]) {
    if (r.date >= today || !r.date.startsWith(year)) continue;
    const k = `${r.date}|${slug(r.name)}`;
    if (!byKey.has(k)) byKey.set(k, { ...r, id: `past-${r.date}-${slug(r.name)}` });
  }
  return [...byKey.values()].sort((a, b) => b.date.localeCompare(a.date));
}

export function findRace(id: string): Race | undefined {
  return current.all.get(id);
}

/** 예정 → 지난 대회로 넘어가며 id가 바뀐 대회도 찾는다. id가 없으면 날짜·이름으로 찾는다. */
export function findRaceLoose(id?: string, name?: string, date?: string): Race | undefined {
  if (id) {
    const hit = current.all.get(id);
    if (hit) return hit;
  }
  const key = id ? id.replace(/^(dom|past|ovs)-/, '') : '';
  const pool = [...current.all.values(), ...current.past];
  if (key) {
    const hit = pool.find((r) => r.id.endsWith(`-${key}`));
    if (hit) return hit;
  }
  const s = name ? slug(name) : '';
  if (!date || s.length < 2) return undefined;
  return pool.find((r) => r.date === date && (slug(r.name).includes(s) || s.includes(slug(r.name))));
}

export const RECORD_SITES = [
  { name: '스포츠타이밍', url: 'https://time.spct.kr/' },
  { name: '스마트칩', url: 'https://www.smartchip.co.kr/' },
  { name: '마이리절트', url: 'https://www.myresult.co.kr/' },
];
