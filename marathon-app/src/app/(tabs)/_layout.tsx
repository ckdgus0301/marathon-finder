import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { plusBottomGap, useBottomGap } from '@/lib/safeArea';
import { colors } from '@/lib/theme';

type IconName = keyof typeof Ionicons.glyphMap;
const icon =
  (on: IconName, off: IconName) =>
  ({ focused, color }: { focused: boolean; color: ColorValue }) => (
    <Ionicons name={focused ? on : off} size={25} color={color as string} />
  );

export default function TabLayout() {
  // 휴대폰 아래쪽 버튼 바(◁ ○ |||) 높이. 탭 높이에 더해야 탭이 바에 가려지지 않는다
  const gap = useBottomGap();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: '#A3A9B2',
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.line, height: plusBottomGap(64, gap), paddingTop: 6, paddingBottom: gap },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: '홈', tabBarIcon: icon('home', 'home-outline') }} />
      <Tabs.Screen name="races" options={{ title: '대회', tabBarIcon: icon('trophy', 'trophy-outline') }} />
      <Tabs.Screen name="map" options={{ title: '지도', tabBarIcon: icon('map', 'map-outline') }} />
      <Tabs.Screen name="my" options={{ title: '내 러닝', tabBarIcon: icon('person-circle', 'person-circle-outline') }} />
      <Tabs.Screen
        name="videos"
        options={{ title: '영상', tabBarIcon: icon('play-circle', 'play-circle-outline') }}
      />
    </Tabs>
  );
}
