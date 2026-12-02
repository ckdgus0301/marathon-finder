import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colors } from '@/lib/theme';

export default function RootLayout() {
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
