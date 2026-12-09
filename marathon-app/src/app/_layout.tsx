import { router, Stack } from 'expo-router';
import '@/lib/webAlert';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { Alert, AppState, Linking, Pressable, ScrollView, Text, View, Platform } from 'react-native';
import { useRaceData } from '@/data/races';
import { useFavorites } from '@/lib/favorites';
import { alertSettings, checkReopened, regTimeStore, syncRaceAlerts } from '@/lib/raceAlerts';
import { checkUpdateOnLaunch } from '@/lib/appUpdate';
import { useBottomGap } from '@/lib/safeArea';
import { alertsOn, checkAndNotify, disableAlerts, enableAlerts } from '@/lib/videoAlerts';
import { loadSavedRaces, refreshRaces } from '@/lib/sync';
import { colors } from '@/lib/theme';

// 예기치 못한 오류가 나도 앱이 바로 꺼지지 않고 내용을 보여 주게 한다 (문제 확인용)
const g = globalThis as unknown as {
  ErrorUtils?: { getGlobalHandler: () => (e: Error, fatal?: boolean) => void; setGlobalHandler: (h: (e: Error, fatal?: boolean) => void) => void };
};
if (g.ErrorUtils) {
  const prev = g.ErrorUtils.getGlobalHandler();
  let shown = false;
  g.ErrorUtils.setGlobalHandler((e, fatal) => {
    if (!fatal) return prev(e, fatal);
    if (shown) return;
    shown = true;
    Alert.alert('오류가 발생했어요', `${e?.name ?? ''}: ${e?.message ?? e}`.slice(0, 600));
  });
}

try {
  loadSavedRaces();
} catch {
  // 저장본 문제는 무시
}

// 대회 상세 같은 화면이 바로 열리거나(링크·알림) 웹앱에서 새로고침돼도 아래에 홈 탭을 깔아 뒤로 가기가 되게 한다
export const unstable_settings = {
  anchor: '(tabs)',
};

/** 화면을 그리다 오류가 나면 앱을 끄는 대신 내용을 보여 준다 */
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 12, backgroundColor: colors.bg }}>
      <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text }}>화면을 여는 중 오류가 났어요</Text>
      <Text selectable style={{ fontSize: 13, color: colors.textSub, lineHeight: 19 }}>
        {error.name}: {error.message}
      </Text>
      <Text selectable style={{ fontSize: 11, color: colors.textMuted }} numberOfLines={12}>
        {error.stack}
      </Text>
      <View style={{ flexDirection: 'row' }}>
        <Pressable onPress={retry} style={{ backgroundColor: colors.brand, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 12 }}>
          <Text style={{ color: '#fff', fontWeight: '700' }}>다시 시도</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

export default function RootLayout() {
  // 대회 정보·신청 화면 맨 아래가 휴대폰 아래쪽 버튼 바(◁ ○ |||)에 가려지지 않게 그 높이만큼 띄운다
  const bottom = useBottomGap();
  // 앱을 켤 때와 다시 앞으로 가져올 때 최신 데이터를 받는다
  useEffect(() => {
    refreshRaces();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refreshRaces());
    return () => sub.remove();
  }, []);

  // 새 버전 확인: 안드로이드는 덮어쓰기 업데이트 안내, 웹앱은 새 배포면 다시 불러오기
  useEffect(() => {
    const t = setTimeout(() => checkUpdateOnLaunch().catch(() => {}), 4000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && Platform.OS === 'web' && checkUpdateOnLaunch().catch(() => {}));
    return () => {
      clearTimeout(t);
      sub.remove();
    };
  }, []);

  // 새 영상 알림: 앱을 켤 때 권한·백그라운드 확인 등록, 켜져 있는 동안 10분마다 확인
  // (웹앱은 휴대폰 알림을 쓸 수 없어 건너뛴다 — 새 영상 탭의 NEW 표시로 확인)
  useEffect(() => {
    if (Platform.OS === 'web') return;
    // 처음 한 번은 알림을 어디에 쓰는지 먼저 설명하고 권한을 묻는다
    const start = () => enableAlerts().then(() => checkAndNotify()).catch(() => {});
    Notifications.getPermissionsAsync()
      .then(({ status, canAskAgain }) => {
        if (status === 'granted') {
          if (alertsOn()) start();
          return;
        }
        if (!canAskAgain || !alertsOn()) return;
        Alert.alert(
          '알림을 보내 드릴까요?',
          '관심 대회의 접수 시작·마감, 대회 전날 준비물, 즐겨 보는 러닝 유튜버의 새 영상을 알려 드려요. 설정에서 언제든 끌 수 있어요.',
          [
            { text: '나중에', style: 'cancel', onPress: () => disableAlerts() },
            { text: '알림 받기', onPress: start },
          ],
        );
      })
      .catch(() => {});
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') checkAndNotify().catch(() => {});
    }, 10 * 60e3);
    let tap: { remove: () => void } | null = null;
    try {
      tap = Notifications.addNotificationResponseReceivedListener((r) => {
        const data = r.notification.request.content.data;
        if (typeof data?.raceId === 'string') router.push({ pathname: '/race/[id]', params: { id: data.raceId } });
        else if (typeof data?.url === 'string') Linking.openURL(data.url);
      });
    } catch {
      tap = null;
    }
    return () => {
      clearInterval(timer);
      tap?.remove();
    };
  }, []);

  // 관심 대회 알림: 관심 대회·대회 데이터·알림 설정이 바뀌면 예약을 다시 맞춘다 (잠깐 기다렸다 한 번에)
  const favorites = useFavorites();
  const updated = useRaceData();
  const settings = alertSettings.use();
  const regTimes = regTimeStore.use();
  useEffect(() => {
    const t = setTimeout(() => {
      // 마감됐던 관심 대회의 추가 접수 확인 (웹앱은 홈 화면 안내만)
      checkReopened(favorites).catch(() => {});
      if (Platform.OS !== 'web') syncRaceAlerts(favorites).catch(() => {});
    }, 1500);
    return () => clearTimeout(t);
  }, [favorites, updated, settings, regTimes]);

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: colors.text,
          headerTitleStyle: { color: colors.text, fontWeight: '700' },
          headerShadowVisible: false,
          headerTitleAlign: 'center',
          contentStyle: { backgroundColor: colors.bg, paddingBottom: bottom },
        }}
      >
        {/* 탭 화면은 아래 탭 막대가 바 높이를 직접 띄우므로 여백을 겹쳐 주지 않는다 */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: '홈', contentStyle: { backgroundColor: colors.bg } }} />
        <Stack.Screen name='plan-setup' options={{ title: '훈련 계획 만들기', headerBackTitle: '뒤로' }} />
        <Stack.Screen name='record-edit' options={{ title: '기록', headerBackTitle: '뒤로' }} />
        <Stack.Screen name='settings' options={{ title: '알림·설정', headerBackTitle: '뒤로' }} />
        <Stack.Screen name='shoes' options={{ title: '러닝화 보기', headerBackTitle: '뒤로' }} />
        <Stack.Screen name='calc' options={{ title: '러닝 계산기', headerBackTitle: '뒤로' }} />
        <Stack.Screen name='race/[id]' options={{ title: '대회 정보', headerBackTitle: '뒤로' }} />
        <Stack.Screen name='apply' options={{ title: '대회 신청', headerBackTitle: '뒤로' }} />
        <Stack.Screen name='year-review' options={{ title: '러닝 결산', headerBackTitle: '뒤로' }} />
      </Stack>
    </>
  );
}
