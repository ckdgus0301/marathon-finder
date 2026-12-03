// 홈 화면 러닝 트렌드: 데이터 저장소의 home.json(정기적으로 조사해 갱신)을 받아 기기에 저장한다.
import Storage from 'expo-sqlite/kv-store';
import { useEffect, useState } from 'react';

export interface Trend {
  tag: string;
  title: string;
  summary: string;
  url?: string;
  source?: string;
}
export interface HomeFeed {
  updated: string;
  headline?: { title: string; body: string };
  trends: Trend[];
}

const URL = 'https://raw.githubusercontent.com/ckdgus0301/marathon-finder-data/main/home.json';
const KEY = 'home:v1';

function loadSaved(): HomeFeed | null {
  try {
    const s = Storage.getItemSync(KEY);
    return s ? JSON.parse(s) : null;
  } catch {
    return null;
  }
}

export function useHomeFeed() {
  const [feed, setFeed] = useState<HomeFeed | null>(loadSaved);

  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 12000);
    fetch(`${URL}?t=${Date.now()}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.text() : Promise.reject()))
      .then((text) => {
        const d = JSON.parse(text) as HomeFeed;
        if (!Array.isArray(d.trends)) return;
        setFeed(d);
        try {
          Storage.setItemSync(KEY, text);
        } catch {
          // 무시
        }
      })
      .catch(() => {})
      .finally(() => clearTimeout(t));
    return () => ctrl.abort();
  }, []);

  return feed;
}
