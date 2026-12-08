// 유튜버 새 영상: 채널별 공개 피드(RSS)를 받아 최신순으로 합친다. 마지막 결과는 기기에 저장.
import Storage from '@/lib/kv';
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { YOUTUBERS } from '@/data/youtubers';

export interface Video {
  id: string;
  channelId: string;
  title: string;
  published: string; // ISO
  views: number;
  thumb: string;
  short: boolean;
}

const KEY = 'videos:v1';
const decode = (s: string) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

async function fetchChannel(channelId: string): Promise<Video[]> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, { signal: ctrl.signal });
    if (!res.ok) return [];
    const xml = await res.text();
    return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => {
      const id = e.match(/<yt:videoId>([^<]+)/)?.[1] ?? '';
      const link = e.match(/<link rel="alternate" href="([^"]+)"/)?.[1] ?? '';
      return {
        id,
        channelId,
        title: decode(e.match(/<title>([^<]*)/)?.[1] ?? ''),
        published: e.match(/<published>([^<]+)/)?.[1] ?? '',
        views: Number(e.match(/<media:statistics views="(\d+)"/)?.[1] ?? 0),
        thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        short: link.includes('/shorts/'),
      };
    });
  } catch {
    return [];
  } finally {
    clearTimeout(t);
  }
}

// 웹은 유튜브 피드를 직접 못 받아서(CORS) 자료 저장소가 30분마다 만드는 목록을 쓴다
const WEB_LIST = 'https://raw.githubusercontent.com/ckdgus0301/marathon-finder-data/main/videos.json';

async function fetchWebList(): Promise<Video[]> {
  try {
    const res = await fetch(`${WEB_LIST}?t=${Date.now()}`);
    if (!res.ok) return [];
    const d = (await res.json()) as { videos?: Video[] };
    const ids = new Set(YOUTUBERS.map((y) => y.id));
    return (d.videos ?? []).filter((v) => ids.has(v.channelId));
  } catch {
    return [];
  }
}

/** 모든 채널의 최근 영상 (최신순) */
export async function fetchAllVideos(): Promise<Video[]> {
  if (Platform.OS === 'web') return fetchWebList();
  const lists = await Promise.all(YOUTUBERS.map((y) => fetchChannel(y.id)));
  return lists.flat().sort((a, b) => b.published.localeCompare(a.published));
}

const listeners = new Set<(s: { at: number; videos: Video[] }) => void>();
export function saveVideos(videos: Video[]) {
  const next = { at: Date.now(), videos };
  try {
    Storage.setItemSync(KEY, JSON.stringify(next));
  } catch {
    // 저장 실패 무시
  }
  listeners.forEach((l) => l(next));
}

function loadSaved(): { at: number; videos: Video[] } | null {
  try {
    const s = Storage.getItemSync(KEY);
    return s ? JSON.parse(s) : null;
  } catch {
    return null;
  }
}

export function useVideos() {
  const [state, setState] = useState(() => loadSaved());
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    const videos = await fetchAllVideos();
    setLoading(false);
    if (!videos.length) return [] as Video[]; // 인터넷 문제 — 저장본 유지
    saveVideos(videos);
    return videos;
  }, []);

  useEffect(() => {
    listeners.add(setState);
    return () => {
      listeners.delete(setState);
    };
  }, []);

  useEffect(() => {
    // 10분 이내에 받은 적 있으면 저장본 사용
    if (!state || Date.now() - state.at > 10 * 60e3) refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { videos: state?.videos ?? [], at: state?.at, loading, refresh };
}

/** 3시간 전 / 어제 / 3일 전 / 12월 1일 */
export function timeAgo(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 3600) return `${Math.max(1, Math.floor(diff / 60))}분 전`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`;
  const days = Math.floor(diff / 86400);
  if (days === 1) return '어제';
  if (days < 7) return `${days}일 전`;
  const d = new Date(iso);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

/** 조회수 12,345 → 1.2만회 */
export function viewsLabel(n: number): string {
  if (n >= 10000) return `조회수 ${(n / 10000).toFixed(n >= 100000 ? 0 : 1)}만회`;
  if (n >= 1000) return `조회수 ${(n / 1000).toFixed(1)}천회`;
  return `조회수 ${n}회`;
}
