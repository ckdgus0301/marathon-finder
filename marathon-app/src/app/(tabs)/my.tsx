import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FavoritesPanel } from '@/components/my/FavoritesPanel';
import { PlanPanel } from '@/components/my/PlanPanel';
import { RecordsPanel } from '@/components/my/RecordsPanel';
import { colors } from '@/lib/theme';

type Seg = 'fav' | 'plan' | 'rec';
const SEGS: [Seg, string][] = [
  ['fav', '관심 대회'],
  ['plan', '훈련 계획'],
  ['rec', '내 기록'],
];

export default function MyRunScreen() {
  const params = useLocalSearchParams<{ seg?: string; t?: string }>();
  const [seg, setSeg] = useState<Seg>('fav');

  useEffect(() => {
    if (params.seg === 'fav' || params.seg === 'plan' || params.seg === 'rec') setSeg(params.seg);
  }, [params.seg, params.t]);

  return (
    <SafeAreaView style={st.screen} edges={['top']}>
      <View style={st.top}>
        <Text style={st.title}>내 러닝</Text>
        <Pressable onPress={() => router.push('/settings')} hitSlop={10} accessibilityLabel="설정">
          <Ionicons name="settings-outline" size={24} color={colors.text} />
        </Pressable>
      </View>
      <View style={st.tabs}>
        {SEGS.map(([k, l]) => (
          <Pressable key={k} style={st.tab} onPress={() => setSeg(k)}>
            <Text style={[st.tabText, seg === k && st.tabTextOn]}>{l}</Text>
            <View style={[st.tabLine, seg === k && st.tabLineOn]} />
          </Pressable>
        ))}
      </View>
      <ScrollView contentContainerStyle={st.content}>
        {seg === 'fav' ? <FavoritesPanel /> : seg === 'plan' ? <PlanPanel /> : <RecordsPanel />}
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: colors.card,
  },
  title: { fontSize: 22, fontWeight: '900', color: colors.text },
  tabs: { flexDirection: 'row', backgroundColor: colors.card },
  tab: { flex: 1, alignItems: 'center', paddingTop: 10 },
  tabText: { fontSize: 15, fontWeight: '600', color: colors.textMuted, paddingBottom: 10 },
  tabTextOn: { color: colors.text, fontWeight: '800' },
  tabLine: { height: 3, alignSelf: 'stretch' },
  tabLineOn: { backgroundColor: colors.brand },
  content: { padding: 16, paddingBottom: 40 },
});
