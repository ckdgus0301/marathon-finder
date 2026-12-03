// 최신 대회 데이터 받기.
// 데이터 저장소(GitHub Actions가 매일 06:00 갱신)에서 races.json 을 받아 기기에 저장하고 화면에 반영한다.
// 인터넷이 없으면 마지막으로 받아 둔 데이터, 그것도 없으면 앱에 포함된 데이터를 쓴다.
import Storage from 'expo-sqlite/kv-store';
import { BUNDLED, getUpdated, setRaceData, type RawData } from '@/data/races';

export const DATA_URL =
  'https://raw.githubusercontent.com/ckdgus0301/marathon-finder-data/main/races.json';
const KEY = 'races:v1';
const TIMEOUT_MS = 15000;

const isValid = (d: unknown): d is RawData =>
  !!d &&
  typeof (d as RawData).updated === 'string' &&
  Array.isArray((d as RawData).domestic) &&
  Array.isArray((d as RawData).past) &&
  Array.isArray((d as RawData).overseas);

/** 기기에 저장해 둔 데이터가 앱에 포함된 것보다 새로우면 그것으로 시작 */
export function loadSavedRaces() {
  try {
    const saved = Storage.getItemSync(KEY);
    if (!saved) return;
    const d = JSON.parse(saved);
    if (isValid(d) && d.updated > BUNDLED.updated) setRaceData(d);
  } catch {
    // 저장본이 깨졌으면 무시
  }
}

/** 최신 데이터를 내려받는다. 결과: 'updated'(새 데이터 반영) | 'same'(이미 최신) | 'failed' */
export async function refreshRaces(): Promise<'updated' | 'same' | 'failed'> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${DATA_URL}?t=${Date.now()}`, { signal: ctrl.signal });
    if (!res.ok) return 'failed';
    const text = await res.text();
    const d = JSON.parse(text);
    if (!isValid(d)) return 'failed';
    if (d.updated <= getUpdated()) return 'same';
    setRaceData(d);
    try {
      Storage.setItemSync(KEY, text);
    } catch {
      // 저장 실패해도 이번 실행에는 반영됨
    }
    return 'updated';
  } catch {
    return 'failed';
  } finally {
    clearTimeout(timer);
  }
}
