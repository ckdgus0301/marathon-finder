// 새 버전 확인: GitHub 릴리스(lpg-app)의 제목 'LPG 최저가 vX.Y.Z'와 설치된 버전을 비교한다.
// 같은 서명으로 만들기 때문에 앱을 지우지 않고 새 APK를 설치하면 덮어쓰기 업데이트된다.
import Constants from 'expo-constants';
import { Alert, Linking, Platform } from 'react-native';
import { getSetting, setSetting } from './data';

const API = 'https://api.github.com/repos/ckdgus0301/marathon-finder/releases/tags/lpg-app';
export const APK_URL = 'https://github.com/ckdgus0301/marathon-finder/releases/download/lpg-app/lpg-finder.apk';

export const currentVersion = () => Constants.nativeAppVersion ?? Constants.expoConfig?.version ?? '0.0.0';

function cmp(a: string, b: string) {
  const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  return 0;
}

async function latest(): Promise<string | undefined> {
  try {
    const r = await fetch(API, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) return undefined;
    const name = String(((await r.json()) as { name?: string }).name ?? '');
    return /v(\d+\.\d+\.\d+)/.exec(name)?.[1];
  } catch {
    return undefined;
  }
}

function ask(v: string, manual: boolean) {
  Alert.alert(
    `새 버전 v${v}이 나왔어요`,
    `지금 버전은 v${currentVersion()}이에요.\n\n앱을 지우지 말고, 받은 파일을 열어 '업데이트'를 누르면 그대로 덮어써져요. 설정한 지역도 그대로 남아요.`,
    [
      { text: '나중에', style: 'cancel', onPress: () => !manual && setSetting('skipVer', v) },
      { text: '업데이트 받기', onPress: () => Linking.openURL(APK_URL).catch(() => {}) },
    ],
  );
}

export async function checkOnLaunch() {
  if (Platform.OS !== 'android') return;
  const v = await latest();
  if (v && cmp(v, currentVersion()) > 0 && getSetting('skipVer', '') !== v) ask(v, false);
}

export async function checkManually(): Promise<string> {
  const v = await latest();
  if (!v) return '버전 정보를 확인하지 못했어요. 인터넷 연결을 확인해 주세요.';
  if (cmp(v, currentVersion()) <= 0) return `최신 버전이에요 (v${currentVersion()})`;
  ask(v, true);
  return `새 버전 v${v}이 있어요`;
}
