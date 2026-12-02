// 목록 필터 상태를 기기에 저장해 다음 실행 때 그대로 복원한다.
import Storage from 'expo-sqlite/kv-store';
import type { Dist, Tab } from '@/data/races';

export interface Filters {
  tab: Tab;
  dists: Dist[];
  regions: string[];
  continents: string[];
}

const KEY = 'filters:v1';
const DEFAULT: Filters = { tab: 'dom', dists: [], regions: [], continents: [] };

export function loadFilters(): Filters {
  try {
    const raw = Storage.getItemSync(KEY);
    return raw ? { ...DEFAULT, ...(JSON.parse(raw) as Partial<Filters>) } : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

export function saveFilters(f: Filters) {
  try {
    Storage.setItemSync(KEY, JSON.stringify(f));
  } catch {
    // 저장 실패는 무시 (다음 실행 때 기본값)
  }
}
