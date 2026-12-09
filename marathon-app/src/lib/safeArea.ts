// 휴대폰 아래쪽 버튼 바(◁ ○ |||)·아이폰 홈 표시줄에 탭·버튼이 가려지지 않게 띄우는 간격
// - 앱: 안드로이드 15부터 화면이 버튼 바 밑까지 그려지므로, 실제 바 높이(숫자)만큼 띄운다.
// - 웹: expo-router가 웹에서는 항상 0을 알려 주므로, 브라우저 값(CSS env)을 그대로 쓴다.
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const WEB_GAP = 'env(safe-area-inset-bottom, 0px)';

/** 아래쪽 바 높이 (앱: 숫자, 웹: CSS env 값) */
export function useBottomGap(): number {
  const bottom = useSafeAreaInsets().bottom;
  // RN Web은 문자열 스타일 값을 CSS로 그대로 쓴다
  return Platform.OS === 'web' ? (WEB_GAP as unknown as number) : bottom;
}

/** 기본 높이에 아래쪽 바 높이를 더한 값 (앱: 숫자, 웹: CSS calc) */
export function plusBottomGap(base: number, gap: number): number {
  return Platform.OS === 'web' ? (`calc(${base}px + ${WEB_GAP})` as unknown as number) : base + gap;
}
