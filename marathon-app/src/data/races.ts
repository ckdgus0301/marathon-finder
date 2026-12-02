// 대회 데이터 타입과 불러오기.
// races.json 은 scripts/build-data.mjs 가 만든다 (npm run data).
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
  registration?: { start: string; end: string };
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
interface RawData {
  updated: string;
  sources: Source[];
  domestic: RawEvent[];
  past: RawEvent[];
  overseas: RawEvent[];
}
const data = raw as unknown as RawData;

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

export const UPDATED = data.updated;
export const SOURCES = data.sources;
export const SOURCE_NAME: Record<string, string> = Object.fromEntries(
  data.sources.map((s) => [s.key, s.name]),
);

const DOMESTIC = uniqueById(data.domestic.map((e) => toRace(e, 'dom')));
const PAST = uniqueById(data.past.map((e) => toRace(e, 'past')));
const OVERSEAS = uniqueById(data.overseas.map((e) => toRace(e, 'ovs')));

export function todayKST(): string {
  return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
}

/** 탭별 대회 목록 (국내·해외: 오늘 이후 / 지난 대회: 올해 끝난 국내 대회, 최근순) */
export function racesFor(tab: Tab): Race[] {
  const today = todayKST();
  if (tab === 'dom') return DOMESTIC.filter((r) => r.date >= today);
  if (tab === 'ovs') return OVERSEAS.filter((r) => r.date >= today);
  const year = today.slice(0, 4);
  const byKey = new Map<string, Race>();
  for (const r of [...PAST, ...DOMESTIC.map((d) => ({ ...d, kind: 'past' as const }))]) {
    if (r.date >= today || !r.date.startsWith(year)) continue;
    const k = `${r.date}|${slug(r.name)}`;
    if (!byKey.has(k)) byKey.set(k, { ...r, id: `past-${r.date}-${slug(r.name)}` });
  }
  return [...byKey.values()].sort((a, b) => b.date.localeCompare(a.date));
}

const ALL = new Map<string, Race>();
for (const t of ['dom', 'ovs', 'past'] as Tab[]) for (const r of racesFor(t)) ALL.set(r.id, r);
for (const r of [...DOMESTIC, ...OVERSEAS]) if (!ALL.has(r.id)) ALL.set(r.id, r);

export function findRace(id: string): Race | undefined {
  return ALL.get(id);
}

export const RECORD_SITES = [
  { name: '스포츠타이밍', url: 'https://time.spct.kr/' },
  { name: '스마트칩', url: 'https://www.smartchip.co.kr/' },
  { name: '마이리절트', url: 'https://www.myresult.co.kr/' },
];
