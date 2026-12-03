import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { AppState, Linking } from 'react-native';
import { alertsOn, checkAndNotify, enableAlerts } from '@/lib/videoAlerts';
import { loadSavedRaces, refreshRaces } from '@/lib/sync';
import { colors } from '@/lib/theme';

loadSavedRaces();

export default function RootLayout() {
  // 앱을 켤 때와 다시 앞으로 가져올 때 최신 데이터를 받는다
  useEffect(() => {
    refreshRaces();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refreshRaces());
    return () => sub.remove();
  }, []);

  // 새 영상 알림: 앱을 켤 때 권한·백그라운드 확인 등록, 켜져 있는 동안 10분마다 확인
  useEffect(() => {
    if (alertsOn()) enableAlerts().then(() => checkAndNotify());
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') checkAndNotify();
    }, 10 * 60e3);
    const tap = Notifications.addNotificationResponseReceivedListener((r) => {
      const url = r.notification.request.content.data?.url;
      if (typeof url === 'string') Linking.openURL(url);
    });
    return () => {
      clearInterval(timer);
      tap.remove();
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
