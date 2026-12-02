import { useMemo, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  FlatList,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  COURSES,
  Course,
  Race,
  REGIONS,
  SAMPLE_RACES,
} from './src/data/races';

const BRAND = '#E8590C';

function daysUntil(date: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${date}T00:00:00`);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

function RaceCard({ race }: { race: Race }) {
  const left = daysUntil(race.registrationEnd);
  const closed = left < 0;
  const urgent = !closed && left <= 7;

  return (
    <Pressable
      style={styles.card}
      onPress={() => race.homepage && Linking.openURL(race.homepage)}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.cardDate}>{race.date}</Text>
        <Text
          style={[
            styles.badge,
            closed ? styles.badgeClosed : urgent ? styles.badgeUrgent : styles.badgeOpen,
          ]}
        >
          {closed ? '접수 마감' : `접수 D-${left}`}
        </Text>
      </View>
      <Text style={styles.cardTitle}>{race.name}</Text>
      <Text style={styles.cardMeta}>📍 {race.location}</Text>
      <Text style={styles.cardMeta}>💰 {race.fee}</Text>
      <View style={styles.courseRow}>
        {race.courses.map((c) => (
          <Text key={c} style={styles.courseTag}>
            {c}
          </Text>
        ))}
      </View>
    </Pressable>
  );
}

export default function App() {
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<string>('전체');
  const [course, setCourse] = useState<Course | null>(null);

  const races = useMemo(() => {
    const q = query.trim();
    return SAMPLE_RACES.filter(
      (r) =>
        (region === '전체' || r.region === region) &&
        (course === null || r.courses.includes(course)) &&
        (q === '' || r.name.includes(q) || r.location.includes(q)),
    ).sort((a, b) => a.date.localeCompare(b.date));
  }, [query, region, course]);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar style="dark" />
        <Text style={styles.title}>전국 마라톤 대회</Text>

        <TextInput
          style={styles.search}
          placeholder="대회명 또는 지역 검색"
          value={query}
          onChangeText={setQuery}
          clearButtonMode="while-editing"
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipScroll}
          contentContainerStyle={styles.chipRow}
        >
          {REGIONS.map((r) => (
            <Chip key={r} label={r} active={region === r} onPress={() => setRegion(r)} />
          ))}
        </ScrollView>

        <View style={[styles.chipRow, styles.courseFilter]}>
          <Chip label="전체 코스" active={course === null} onPress={() => setCourse(null)} />
          {COURSES.map((c) => (
            <Chip key={c} label={c} active={course === c} onPress={() => setCourse(c)} />
          ))}
        </View>

        <FlatList
          data={races}
          keyExtractor={(r) => r.id}
          renderItem={({ item }) => <RaceCard race={item} />}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <Text style={styles.count}>
              {races.length}개 대회 · 현재 예시 데이터
            </Text>
          }
          ListEmptyComponent={<Text style={styles.empty}>조건에 맞는 대회가 없습니다.</Text>}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  title: { fontSize: 24, fontWeight: '700', paddingHorizontal: 16, paddingTop: 8 },
  search: {
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#DEE2E6',
    fontSize: 15,
  },
  chipScroll: { flexGrow: 0, marginTop: 12 },
  chipRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16 },
  courseFilter: { marginTop: 8, flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#DEE2E6',
  },
  chipActive: { backgroundColor: BRAND, borderColor: BRAND },
  chipText: { fontSize: 13, color: '#495057' },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  list: { padding: 16, gap: 12 },
  count: { fontSize: 13, color: '#868E96' },
  empty: { textAlign: 'center', color: '#868E96', marginTop: 40 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardDate: { fontSize: 13, color: BRAND, fontWeight: '600' },
  badge: {
    fontSize: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden',
  },
  badgeOpen: { backgroundColor: '#E7F5FF', color: '#1971C2' },
  badgeUrgent: { backgroundColor: '#FFF0F6', color: '#C2255C' },
  badgeClosed: { backgroundColor: '#F1F3F5', color: '#868E96' },
  cardTitle: { fontSize: 17, fontWeight: '700', marginTop: 6 },
  cardMeta: { fontSize: 13, color: '#495057', marginTop: 4 },
  courseRow: { flexDirection: 'row', gap: 6, marginTop: 8 },
  courseTag: {
    fontSize: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: '#FFF4E6',
    color: BRAND,
    overflow: 'hidden',
  },
});
