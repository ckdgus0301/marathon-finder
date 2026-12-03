import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { WEEKDAYS } from '@/lib/date';
import { colors, shadow } from '@/lib/theme';

/** 달력: 대회가 있는 날에 개수 표시, 날짜를 누르면 그날 대회만 */
export function MonthCalendar({
  month,
  counts,
  selectedDay,
  today,
  onMonth,
  onDay,
}: {
  month: string; // YYYY-MM
  counts: Record<string, number>; // YYYY-MM-DD → 개수
  selectedDay: string;
  today: string;
  onMonth: (ym: string) => void;
  onDay: (date: string) => void;
}) {
  const [y, m] = month.split('-').map(Number);
  const first = new Date(y, m - 1, 1).getDay();
  const days = new Date(y, m, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(first).fill(null),
    ...Array.from({ length: days }, (_, i) => i + 1),
  ];
  while (cells.length % 7) cells.push(null);

  const shift = (n: number) => {
    const d = new Date(y, m - 1 + n, 1);
    onMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  return (
    <View style={styles.box}>
      <View style={styles.head}>
        <Pressable onPress={() => shift(-1)} hitSlop={12}>
          <Ionicons name="chevron-back" size={22} color={colors.textSub} />
        </Pressable>
        <Text style={styles.title}>
          {y}년 {m}월
        </Text>
        <Pressable onPress={() => shift(1)} hitSlop={12}>
          <Ionicons name="chevron-forward" size={22} color={colors.textSub} />
        </Pressable>
      </View>

      <View style={styles.row}>
        {WEEKDAYS.map((w, i) => (
          <Text key={w} style={[styles.wd, i === 0 && styles.sun, i === 6 && styles.sat]}>
            {w}
          </Text>
        ))}
      </View>

      {Array.from({ length: cells.length / 7 }, (_, r) => (
        <View key={r} style={styles.row}>
          {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
            if (!d) return <View key={i} style={styles.cell} />;
            const date = `${month}-${String(d).padStart(2, '0')}`;
            const n = counts[date] ?? 0;
            const sel = date === selectedDay;
            return (
              <Pressable key={i} style={styles.cell} onPress={() => onDay(sel ? '' : date)} disabled={!n && !sel}>
                <View style={[styles.dayWrap, sel && styles.daySel, date === today && !sel && styles.dayToday]}>
                  <Text
                    style={[
                      styles.day,
                      i === 0 && styles.sun,
                      i === 6 && styles.sat,
                      !n && styles.dayEmpty,
                      sel && styles.daySelText,
                    ]}
                  >
                    {d}
                  </Text>
                </View>
                {n > 0 ? (
                  <Text style={[styles.count, sel && { color: colors.brand }]}>{n}개</Text>
                ) : (
                  <Text style={styles.count}> </Text>
                )}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.card, borderRadius: 18, padding: 14, ...shadow },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 6,
    marginBottom: 8,
  },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
  row: { flexDirection: 'row' },
  wd: { flex: 1, textAlign: 'center', fontSize: 12, color: colors.textMuted, paddingVertical: 6 },
  cell: { flex: 1, alignItems: 'center', paddingVertical: 3 },
  dayWrap: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  daySel: { backgroundColor: colors.brand },
  dayToday: { borderWidth: 1, borderColor: colors.brand },
  day: { fontSize: 15, fontWeight: '600', color: colors.text },
  dayEmpty: { color: '#C3C8CF', fontWeight: '400' },
  daySelText: { color: '#fff' },
  sun: { color: '#E5484D' },
  sat: { color: '#3B82F6' },
  count: { fontSize: 10, fontWeight: '700', color: colors.textMuted, height: 14 },
});
