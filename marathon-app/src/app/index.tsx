import { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Chip } from '@/components/Chip';
import { RaceCard } from '@/components/RaceCard';
import { COURSES, type Course, REGIONS, SAMPLE_RACES } from '@/data/races';
import { daysUntil } from '@/lib/date';
import { useFavorites } from '@/lib/favorites';
import { colors } from '@/lib/theme';

export default function RaceListScreen() {
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<string>('전체');
  const [course, setCourse] = useState<Course | null>(null);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [hidePast, setHidePast] = useState(true);
  const favorites = useFavorites();

  const races = useMemo(() => {
    const q = query.trim();
    return SAMPLE_RACES.filter(
      (r) =>
        (region === '전체' || r.region === region) &&
        (course === null || r.courses.includes(course)) &&
        (!onlyFavorites || favorites.has(r.id)) &&
        (!hidePast || daysUntil(r.date) >= 0) &&
        (q === '' || r.name.includes(q) || r.location.includes(q)),
    ).sort((a, b) => a.date.localeCompare(b.date));
  }, [query, region, course, onlyFavorites, hidePast, favorites]);

  return (
    <FlatList
      data={races}
      keyExtractor={(r) => r.id}
      renderItem={({ item }) => <RaceCard race={item} favorite={favorites.has(item.id)} />}
      contentContainerStyle={styles.list}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View style={styles.header}>
          <TextInput
            style={styles.search}
            placeholder="대회명 또는 지역 검색"
            placeholderTextColor={colors.textMuted}
            value={query}
            onChangeText={setQuery}
            clearButtonMode="while-editing"
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.chipRow}>
              {REGIONS.map((r) => (
                <Chip key={r} label={r} active={region === r} onPress={() => setRegion(r)} />
              ))}
            </View>
          </ScrollView>
          <View style={[styles.chipRow, styles.wrap]}>
            <Chip label="전체 코스" active={course === null} onPress={() => setCourse(null)} />
            {COURSES.map((c) => (
              <Chip key={c} label={c} active={course === c} onPress={() => setCourse(c)} />
            ))}
          </View>
          <View style={[styles.chipRow, styles.wrap]}>
            <Chip
              label={`★ 즐겨찾기 ${favorites.size}`}
              active={onlyFavorites}
              onPress={() => setOnlyFavorites((v) => !v)}
            />
            <Chip
              label="지난 대회 숨기기"
              active={hidePast}
              onPress={() => setHidePast((v) => !v)}
            />
          </View>
          <Text style={styles.count}>{races.length}개 대회 · 현재 예시 데이터</Text>
        </View>
      }
      ListEmptyComponent={
        <Text style={styles.empty}>
          {onlyFavorites ? '즐겨찾기한 대회가 없습니다.' : '조건에 맞는 대회가 없습니다.'}
        </Text>
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12 },
  header: { gap: 10, marginBottom: 2 },
  search: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    fontSize: 15,
    color: colors.text,
  },
  chipRow: { flexDirection: 'row', gap: 8 },
  wrap: { flexWrap: 'wrap' },
  count: { fontSize: 13, color: colors.textMuted },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 40 },
});
