// 대회 데이터 빌드 스크립트
//
// 1) src/data/raw/ 의 원본(웹 버전 '전국 마라톤 대회 찾기'에서 내려받은 data/past/overseas.json)을 읽고
// 2) 다가오는 국내 대회마다 마라모아(maramoa.run) 대회 상세에서
//    장소·좌표·접수기간·주최·공식 홈페이지·참가비를 찾아 보강한 뒤
// 3) 앱이 읽는 src/data/races.json 을 만든다.
//
// 실행: npm run data   (상세 페이지는 1초 간격으로 요청, scripts/.cache 에 캐시)

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW = path.join(ROOT, 'src/data/raw');
const OUT = path.join(ROOT, 'src/data/races.json');
const CACHE = path.join(ROOT, 'scripts/.cache');
const BASE = 'https://maramoa.run';
const UA = 'Mozilla/5.0 (compatible; marathon-finder-databuild/1.0)';
const DELAY_MS = 1000;
const CACHE_MAX_AGE_MS = 12 * 3600e3;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const readJson = async (f) => JSON.parse(await readFile(path.join(RAW, f), 'utf8'));

const decode = (s) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
const textOf = (html) => decode(html.replace(/<[^>]+>/g, '|')).replace(/\s*\|[\s|]*/g, '|');

async function fetchCached(url) {
  const file = path.join(CACHE, url.replace(/^https?:\/\//, '').replace(/[^a-z0-9]+/gi, '_') + '.html');
  if (existsSync(file)) {
    const { mtimeMs } = await import('node:fs').then((fs) => fs.statSync(file));
    if (Date.now() - mtimeMs < CACHE_MAX_AGE_MS) return readFile(file, 'utf8');
  }
  await sleep(DELAY_MS);
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const html = await res.text();
  await writeFile(file, html);
  return html;
}

// ---- 이름 유사도 ----
const norm = (s) =>
  s
    .replace(/제?\s*\d+\s*회/g, '')
    .replace(/20\d\d/g, '')
    .replace(/대회\s*취소|취소/g, '')
    .replace(/[^가-힣a-zA-Z0-9]/g, '')
    .toLowerCase();
function similarity(a, b) {
  const A = norm(a),
    B = norm(b);
  if (!A || !B) return 0;
  if (A === B || A.includes(B) || B.includes(A)) return 1;
  const grams = (s) => new Set([...Array(Math.max(s.length - 1, 1)).keys()].map((i) => s.slice(i, i + 2)));
  const ga = grams(A),
    gb = grams(B);
  let inter = 0;
  ga.forEach((g) => gb.has(g) && inter++);
  return inter / (ga.size + gb.size - inter);
}

// ---- 마라모아 캘린더(월별) → 대회 목록 ----
async function loadCalendar(ym) {
  const [y, m] = ym.split('-');
  const html = await fetchCached(`${BASE}/calendar/${y}/${m}`);
  const out = [];
  for (const [, id, inner] of html.matchAll(/<a[^>]+href="\/race\/(\d+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const parts = textOf(inner).split('|').map((s) => s.trim()).filter((s) => s && s !== '·');
    const dm = parts[0]?.match(/(\d+)월\s*(\d+)일/);
    if (!dm) continue;
    const date = `${y}-${String(dm[1]).padStart(2, '0')}-${String(dm[2]).padStart(2, '0')}`;
    const statusIdx = parts.findIndex((p) => /마감|접수|예정/.test(p));
    const name = parts[statusIdx + 1] ?? parts[parts.length - 2];
    out.push({ id, date, region: parts[1], name });
  }
  return out;
}

// ---- 마라모아 대회 상세 ----
function parseRace(html) {
  const info = {};
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((m) => {
      try {
        return JSON.parse(m[1]);
      } catch {
        return null;
      }
    })
    .find((j) => j && j['@type'] === 'SportsEvent');
  if (ld) {
    if (ld.location?.name) info.location = ld.location.name;
    if (ld.location?.geo?.latitude)
      info.geo = { lat: ld.location.geo.latitude, lng: ld.location.geo.longitude };
    if (ld.organizer?.name) info.organizer = ld.organizer.name;
  }
  const body = textOf(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ''));
  const reg = body.match(/접수기간\|([0-9-]{10})\s*~\s*([0-9-]{10})/);
  if (reg) info.registration = { start: reg[1], end: reg[2] };
  const noteIdx = body.indexOf('공식 홈페이지 바로가기');
  const head = body.indexOf('주최|');
  if (head >= 0 && noteIdx > head) {
    const notes = body
      .slice(head, noteIdx)
      .split('|')
      .slice(2)
      .join(' ')
      .trim();
    if (notes) info.notes = notes.slice(0, 400);
  }
  const feeSrc = info.notes ?? '';
  const fee = feeSrc.match(
    /참가비\s*[:：]?\s*((?:(?!입금|계좌|예금주|접수|문의|※|기념품|환불)[\s\S]){0,90})/,
  );
  if (fee) {
    // 금액(원)이 들어간 마지막 위치까지만 남긴다
    const cut = fee[1].lastIndexOf('원');
    const v = cut > 0 ? fee[1].slice(0, cut + 1).replace(/[\s,/·-]+$/, '').trim() : '';
    if (/\d/.test(v)) info.fee = v;
  }
  const hp = html.match(
    /<a[^>]+href="(https?:\/\/(?!maramoa\.run)[^"]+)"[^>]*>(?:(?!<\/a>)[\s\S]){0,1500}?공식 홈페이지/,
  );
  if (hp) info.homepage = decode(hp[1]);
  return info;
}

// ---- 메인 ----
const DIST_ORDER = ['full', 'half', '10k', '5k', 'etc'];
const slim = (e) => ({
  date: e.date,
  name: e.name,
  dist: e.dist,
  region: e.region,
  tags: [...(e.tags ?? [])].sort((a, b) => DIST_ORDER.indexOf(a) - DIST_ORDER.indexOf(b)),
  ...(e.src?.length ? { src: e.src } : {}),
  ...(e.timing?.length ? { timing: e.timing } : {}),
  ...(e.cancelled ? { cancelled: true } : {}),
});

await mkdir(CACHE, { recursive: true });
const data = await readJson('data.json');
const past = await readJson('past.json');
const overseas = await readJson('overseas.json');
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

const domestic = data.events.filter((e) => e.region !== '해외').map(slim);
const upcoming = domestic.filter((e) => e.date >= today);
const months = [...new Set(upcoming.map((e) => e.date.slice(0, 7)))].sort();

const calendar = [];
for (const ym of months) {
  try {
    calendar.push(...(await loadCalendar(ym)));
  } catch (err) {
    console.warn('캘린더 실패', ym, err.message);
  }
}
console.log(`마라모아 캘린더 ${months.length}개월, 대회 ${calendar.length}개`);

let matched = 0;
for (const e of upcoming) {
  const candidates = calendar
    .filter((c) => c.date === e.date)
    .map((c) => ({ c, score: similarity(e.name, c.name) + (c.region === e.region ? 0.15 : 0) }))
    .sort((a, b) => b.score - a.score);
  const best = candidates[0];
  if (!best || best.score < 0.45) continue;
  try {
    const html = await fetchCached(`${BASE}/race/${best.c.id}`);
    Object.assign(e, parseRace(html), { ref: `${BASE}/race/${best.c.id}` });
    matched++;
  } catch (err) {
    console.warn('상세 실패', e.name, err.message);
  }
}
console.log(`다가오는 국내 ${upcoming.length}개 중 상세 정보 보강 ${matched}개`);

const pastSlim = past.events.filter((e) => e.region !== '해외').map(slim);
const out = {
  updated: data.updated,
  sources: [
    ...(data.sources ?? []),
    { key: 'MM', name: '마라모아(상세 정보)', url: `${BASE}/list` },
  ],
  domestic,
  past: pastSlim,
  overseas: overseas.events.map((e) => ({ ...e, tags: e.tags ?? [] })),
};
await writeFile(OUT, JSON.stringify(out));
const s = (k) => upcoming.filter((e) => e[k]).length;
console.log(
  `저장: ${path.relative(ROOT, OUT)} · 장소 ${s('location')} · 접수기간 ${s('registration')} · 홈페이지 ${s('homepage')} · 참가비 ${s('fee')}`,
);
