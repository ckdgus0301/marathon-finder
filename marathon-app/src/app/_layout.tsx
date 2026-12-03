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
          headerTintColor: colors.brand,
          headerTitleStyle: { color: colors.text },
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: '🏃 전국 마라톤 대회 찾기' }} />
        <Stack.Screen name="race/[id]" options={{ title: '대회 정보', headerBackTitle: '목록' }} />
      </Stack>
    </>
  );
}
