import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fmtPace, fmtTime } from '@/lib/calc';
import { shortDate } from '@/lib/date';
import { isPB, personalBests, recDistKm, recDistLabel, recordStore, type RunRecord } from '@/lib/records';
import { colors, distColor } from '@/lib/theme';
import { Card, Empty, MainButton, SectionTitle } from './common';

function RecordRow({ r, list }: { r: RunRecord; list: RunRecord[] }) {
  const km = recDistKm(r.dist, r.km);
  const tint = r.dist === 'etc' ? colors.textMuted : distColor[r.dist];
  return (
    <Pressable style={st.row} onPress={() => router.push({ pathname: '/record-edit', params: { id: r.id } })}>
      <View style={[st.tag, { backgroundColor: `${tint}1A` }]}>
        <Text style={[st.tagText, { color: tint }]}>{r.dist === 'etc' ? `${km}K` : recDistLabel(r.dist)}</Text>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={st.name} numberOfLines={1}>
          {r.name}
        </Text>
        <Text style={st.meta}>
          {shortDate(r.date)}
          {km ? ` · ${fmtPace(r.sec / km)}/km` : ''}
          {r.memo ? ` · ${r.memo}` : ''}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={st.time}>{fmtTime(r.sec)}</Text>
        {isPB(r, list) && <Text style={st.pb}>PB</Text>}
      </View>
    </Pressable>
  );
}

export function RecordsPanel() {
  const list = recordStore.use();
  const pbs = personalBests(list);

  if (!list.length) {
    return (
      <Empty
        icon="medal"
        title="완주 기록을 남겨 보세요"
        sub={'대회 기록을 저장하면 종목별 최고 기록(PB)과\n페이스를 한눈에 볼 수 있어요.'}
        action="첫 기록 입력"
        onAction={() => router.push('/record-edit')}
      />
    );
  }

  const years = [...new Set(list.map((r) => r.date.slice(0, 4)))];
  const thisYear = list.filter((r) => r.date.startsWith(String(new Date().getFullYear())));
  const totalKm = thisYear.reduce((s, r) => s + recDistKm(r.dist, r.km), 0);

  return (
    <View style={{ gap: 12 }}>
      <SectionTitle title="나의 최고 기록" />
      <View style={st.pbGrid}>
        {(['full', 'half', '10k', '5k'] as const).map((d) => {
          const b = pbs[d];
          return (
            <Card key={d} style={st.pbCard}>
              <Text style={[st.pbDist, { color: distColor[d] }]}>{recDistLabel(d)}</Text>
              <Text style={[st.pbTime, !b && { color: '#C5CAD1' }]}>{b ? fmtTime(b.sec) : '-'}</Text>
              <Text style={st.pbSub} numberOfLines={1}>
                {b ? `${shortDate(b.date, false)} · ${fmtPace(b.sec / recDistKm(d))}/km` : '기록 없음'}
              </Text>
            </Card>
          );
        })}
      </View>
      <Pressable onPress={() => router.push('/year-review')}>
        <Card style={st.year}>
          <Ionicons name="trophy" size={22} color="#F59F00" />
          <Text style={[st.yearText, { flex: 1 }]}>
            올해 {thisYear.length}개 대회 · 총 {Math.round(totalKm * 10) / 10}km 완주
          </Text>
          <Text style={st.yearMore}>결산 보기 ›</Text>
        </Card>
      </Pressable>

      <MainButton label="기록 추가" icon="add" onPress={() => router.push('/record-edit')} />

      {years.map((y) => (
        <View key={y} style={{ gap: 8 }}>
          <SectionTitle title={`${y}년`} />
          <Card style={{ paddingVertical: 4 }}>
            {list
              .filter((r) => r.date.startsWith(y))
              .map((r) => (
                <RecordRow key={r.id} r={r} list={list} />
              ))}
          </Card>
        </View>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  pbGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pbCard: { width: '48%', flexGrow: 1, gap: 4, paddingVertical: 14 },
  pbDist: { fontSize: 13, fontWeight: '800' },
  pbTime: { fontSize: 22, fontWeight: '900', color: colors.text },
  pbSub: { fontSize: 12, color: colors.textMuted },
  year: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14 },
  yearText: { fontSize: 15, fontWeight: '700', color: colors.text },
  yearMore: { fontSize: 13, fontWeight: '800', color: colors.brand },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  tag: { width: 48, paddingVertical: 6, borderRadius: 8, alignItems: 'center' },
  tagText: { fontSize: 13, fontWeight: '800' },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  meta: { fontSize: 12, color: colors.textMuted },
  time: { fontSize: 16, fontWeight: '800', color: colors.text },
  pb: { fontSize: 11, fontWeight: '900', color: '#fff', backgroundColor: '#F59F00', paddingHorizontal: 6, borderRadius: 4, overflow: 'hidden', marginTop: 2 },
});
