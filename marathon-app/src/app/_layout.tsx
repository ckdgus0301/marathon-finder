import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';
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
