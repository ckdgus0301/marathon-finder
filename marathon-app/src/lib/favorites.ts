// 즐겨찾기: 기기에 저장(expo-sqlite kv-store)하고 화면 간에 공유한다.
import { useSyncExternalStore } from 'react';
import Storage from '@/lib/kv';

const KEY = 'favorites:v1';
const listeners = new Set<() => void>();

function load(): Set<string> {
  try {
    const raw = Storage.getItemSync(KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

let favorites: Set<string> = load();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function toggleFavorite(id: string) {
  const next = new Set(favorites);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  favorites = next;
  try {
    Storage.setItemSync(KEY, JSON.stringify([...next]));
  } catch {
    // 저장 실패해도 이번 실행 중에는 화면에 반영된다.
  }
  listeners.forEach((l) => l());
}

export function useFavorites(): Set<string> {
  return useSyncExternalStore(subscribe, () => favorites);
}

/** 지금 관심 대회 id 목록 */
export const getFavorites = (): string[] => [...favorites];

/** 관심 대회 목록을 통째로 바꾼다 (백업 불러오기) */
export function setFavorites(ids: Iterable<string>) {
  favorites = new Set(ids);
  try {
    Storage.setItemSync(KEY, JSON.stringify([...favorites]));
  } catch {
    // 저장 실패해도 이번 실행 중에는 화면에 반영된다.
  }
  listeners.forEach((l) => l());
}

/** 관심 대회로 추가 (이미 있으면 그대로) */
export function addFavorite(id: string) {
  if (!favorites.has(id)) toggleFavorite(id);
}
