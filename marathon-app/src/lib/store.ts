// 기기에 저장되는 작은 상태 저장소 (expo-sqlite kv-store + 화면 간 공유)
import { useSyncExternalStore } from 'react';
import Storage from 'expo-sqlite/kv-store';

export interface Store<T> {
  get: () => T;
  set: (next: T) => void;
  update: (fn: (prev: T) => T) => void;
  subscribe: (l: () => void) => () => void;
  use: () => T;
}

export function createStore<T>(key: string, initial: T): Store<T> {
  let value: T = initial;
  try {
    const raw = Storage.getItemSync(key);
    if (raw) value = JSON.parse(raw) as T;
  } catch {
    value = initial;
  }
  const listeners = new Set<() => void>();
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  };
  const set = (next: T) => {
    value = next;
    try {
      Storage.setItemSync(key, JSON.stringify(next));
    } catch {
      // 저장 실패해도 이번 실행 중에는 반영된다
    }
    listeners.forEach((l) => l());
  };
  return {
    get: () => value,
    set,
    update: (fn) => set(fn(value)),
    subscribe,
    use: () => useSyncExternalStore(subscribe, () => value),
  };
}

/** YYYY-MM-DD 날짜에 n일 더하기 */
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
