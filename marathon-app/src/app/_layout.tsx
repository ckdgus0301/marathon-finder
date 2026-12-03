import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { Alert, AppState, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { alertsOn, checkAndNotify, enableAlerts } from '@/lib/videoAlerts';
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
  // 앱을 켤 때와 다시 앞으로 가져올 때 최신 데이터를 받는다
  useEffect(() => {
    refreshRaces();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refreshRaces());
    return () => sub.remove();
  }, []);

  // 새 영상 알림: 앱을 켤 때 권한·백그라운드 확인 등록, 켜져 있는 동안 10분마다 확인
  useEffect(() => {
    if (alertsOn()) enableAlerts().then(() => checkAndNotify()).catch(() => {});
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') checkAndNotify().catch(() => {});
    }, 10 * 60e3);
    let tap: { remove: () => void } | null = null;
    try {
      tap = Notifications.addNotificationResponseReceivedListener((r) => {
        const url = r.notification.request.content.data?.url;
        if (typeof url === 'string') Linking.openURL(url);
      });
    } catch {
      tap = null;
    }
    return () => {
      clearInterval(timer);
      tap?.remove();
    };
  }, []);

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: colors.text,
          headerTitleStyle: { color: colors.text, fontWeight: '700' },
          headerShadowVisible: false,
          headerTitleAlign: 'center',
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: '홈' }} />
        <Stack.Screen name='races' options={{ headerShown: false }} />
        <Stack.Screen name='favorites' options={{ title: '즐겨찾기', headerBackTitle: '뒤로' }} />
        <Stack.Screen name='shoes' options={{ title: '러닝화 보기', headerBackTitle: '뒤로' }} />
        <Stack.Screen name='calc' options={{ title: '러닝 계산기', headerBackTitle: '뒤로' }} />
        <Stack.Screen name='race/[id]' options={{ title: '대회 정보', headerBackTitle: '뒤로' }} />
      </Stack>
    </>
  );
}
