// 새 버전 확인
// - 안드로이드 앱: 공유 링크 저장소의 최신 릴리스(app-vX.Y.Z)와 설치된 버전을 비교한다.
//   새 APK는 같은 서명이라 지우지 않고 그대로 설치하면 덮어쓰기 업데이트되고 기록·관심 대회가 유지된다.
// - 웹앱: 배포된 version.json과 지금 화면의 버전이 다르면 새로 불러온다.
import Constants from 'expo-constants';
import { Alert, Linking, Platform } from 'react-native';
import { createStore } from '@/lib/store';

const LATEST_API = 'https://api.github.com/repos/ckdgus0301/marathon-finder-data/releases/latest';
export const APK_URL = 'https://github.com/ckdgus0301/marathon-finder-data/releases/latest/download/42195.apk';

export const currentVersion = (): string => Constants.nativeAppVersion ?? Constants.expoConfig?.version ?? '0.0.0';

/** '1.10.0' > '1.9.2' 같은 비교. a가 더 새 버전이면 양수 */
export function compareVersion(a: string, b: string): number {
  const pa = a.split('.').map((x) => parseInt(x, 10) || 0);
  const pb = b.split('.').map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

/** 최신 릴리스 버전 (못 읽으면 undefined) */
export async function latestVersion(): Promise<string | undefined> {
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(LATEST_API, { headers: { Accept: 'application/vnd.github+json' }, signal: ctl.signal });
    clearTimeout(t);
    if (!r.ok) return undefined;
    const tag = String(((await r.json()) as { tag_name?: string }).tag_name ?? '');
    const m = /^app-v(\d+\.\d+\.\d+)$/.exec(tag);
    return m?.[1];
  } catch {
    return undefined;
  }
}

/** 이미 '나중에'를 누른 버전 (같은 버전은 앱을 켤 때 다시 묻지 않는다) */
const skipped = createStore<string>('appUpdate:skipped', '');

export function openUpdateDownload() {
  Linking.openURL(APK_URL).catch(() => {});
}

function askUpdate(latest: string, fromSettings: boolean) {
  Alert.alert(
    `새 버전 v${latest}이 나왔어요`,
    `지금 버전은 v${currentVersion()}이에요.\n\n앱을 지우지 말고, 받은 파일을 열어 '업데이트'(설치)를 누르면 그대로 덮어써져요. 관심 대회·기록·훈련 계획도 그대로 남아요.`,
    [
      { text: '나중에', style: 'cancel', onPress: () => !fromSettings && skipped.set(latest) },
      { text: '업데이트 받기', onPress: openUpdateDownload },
    ],
  );
}

/** 앱을 켤 때: 안드로이드는 새 버전이 있으면 한 번 묻고, 웹앱은 새 배포가 있으면 새로 불러온다 */
export async function checkUpdateOnLaunch() {
  if (Platform.OS === 'web') return reloadIfNewWeb();
  if (Platform.OS !== 'android') return;
  const latest = await latestVersion();
  if (!latest || compareVersion(latest, currentVersion()) <= 0 || skipped.get() === latest) return;
  askUpdate(latest, false);
}

/** 설정 화면의 '업데이트 확인' 버튼 */
export async function checkUpdateManually(): Promise<string> {
  if (Platform.OS === 'web') {
    const changed = await reloadIfNewWeb();
    return changed ? '새 버전을 불러오는 중이에요' : `최신 버전이에요 (v${currentVersion()})`;
  }
  const latest = await latestVersion();
  if (!latest) return '버전 정보를 확인하지 못했어요. 인터넷 연결을 확인해 주세요';
  if (compareVersion(latest, currentVersion()) <= 0) return `최신 버전이에요 (v${currentVersion()})`;
  askUpdate(latest, true);
  return `새 버전 v${latest}이 있어요`;
}

/** 웹앱: 배포된 version.json의 버전이 지금과 다르면 새로고침 (홈 화면 앱이 오래 켜져 있을 때 대비) */
async function reloadIfNewWeb(): Promise<boolean> {
  try {
    const base = (process.env.EXPO_BASE_URL ?? '').replace(/\/$/, '');
    const r = await fetch(`${base}/version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return false;
    const v = String(((await r.json()) as { build?: string }).build ?? '');
    const mine = process.env.EXPO_PUBLIC_WEB_BUILD ?? '';
    if (!v || !mine || v === mine) return false;
    // 브라우저 캐시 때문에 새로고침해도 옛 화면이면 무한 새로고침이 되지 않게 버전마다 한 번만
    const key = 'appUpdate:reloaded';
    if (window.sessionStorage.getItem(key) === v) return false;
    window.sessionStorage.setItem(key, v);
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}
