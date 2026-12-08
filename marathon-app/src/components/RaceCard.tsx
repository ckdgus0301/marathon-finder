import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DIST_LABEL, type Race } from '@/data/races';
import { ddayLabel, registrationStatus, shortDate, STATUS_SHORT, WEEKDAYS } from '@/lib/date';
import { toggleFavorite } from '@/lib/favorites';
import { colors, distColor, shadow } from '@/lib/theme';

const STATUS_COLOR = {
  before: colors.beforeText,
  open: colors.openText,
  urgent: colors.urgentText,
  closed: colors.textMuted,
} as const;

/** 거리 칩: 5K · 10K · 하프 · 풀 (+ 기타 종목 문자열) */
export function distChips(race: Race): string[] {
  const chips = race.tags.filter((t) => t !== 'etc').map((t) => DIST_LABEL[t].replace('km', 'K'));
  if (race.tags.includes('etc') || !chips.length) {
    const extra = race.dist
      .split(/[·,]/)
      .map((s) => s.trim())
      .filter((s) => s && !/^(풀|하프|10km|5km|10K|5K)$/i.test(s));
    chips.push(...extra.slice(0, 2));
  }
  return [...new Set(chips)].slice(0, 4);
}

/** 왼쪽 날짜 타일 (월 / 일 / 요일) */
function DateTile({ race }: { race: Race }) {
  const d = new Date(`${race.date}T00:00:00`);
  const main = race.tags.find((t) => t !== 'etc');
  const tint = main ? distColor[main] : colors.textMuted;
  const dd = ddayLabel(race.date);
  return (
    <View style={[styles.tile, { backgroundColor: `${tint}14` }]}>
      <Text style={[styles.tileMonth, { color: tint }]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
        {d.getMonth() + 1}월
      </Text>
      <Text style={[styles.tileDay, { color: tint }]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
        {d.getDate()}
      </Text>
      <Text style={[styles.tileWd, { color: tint }]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
        {WEEKDAYS[d.getDay()]}요일
      </Text>
      {dd !== '종료' && (
        <Text style={[styles.tileDd, { backgroundColor: tint }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {dd}
        </Text>
      )}
    </View>
  );
}

export function RaceCard({
  race,
  favorite,
  flat,
}: {
  race: Race;
  favorite: boolean;
  /** 묶음 카드 안에 들어갈 때 (그림자·둥근 모서리 없음) */
  flat?: boolean;
}) {
  const ovs = race.kind === 'ovs';
  const place = ovs
    ? `${race.city ?? ''}${race.continent ? ` · ${race.continent}` : ''}`
    : race.location
      ? `${race.location} · ${race.region}`
      : `${race.region} (장소 미확인)`;
  const status = race.kind === 'dom' && race.registration ? registrationStatus(race.registration) : null;

  return (
    <Link href={{ pathname: '/race/[id]', params: { id: race.id } }} asChild>
      <Pressable style={StyleSheet.flatten([styles.card, !flat && styles.cardFloat])}>
        <View style={styles.body}>
          <View style={styles.info}>
            <Text style={[styles.name, race.cancelled && styles.cancelled]} numberOfLines={2}>
              {race.name}
            </Text>
            <View style={styles.metaRow}>
              <Ionicons name="location-outline" size={15} color={colors.textMuted} />
              <Text style={styles.meta} numberOfLines={1}>
                {place}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Ionicons name="calendar-outline" size={15} color={colors.textMuted} />
              {/* 날짜는 줄이지 않고, 규모 글이 길면 한 줄로 자른다 (글자 크기를 키운 휴대폰에서 날짜가 세로로 쪼개지던 문제) */}
              <Text style={styles.metaDate} numberOfLines={1}>
                {shortDate(race.date)}
              </Text>
              {ovs && !!race.size && (
                <Text style={styles.metaLight} numberOfLines={1}>
                  · {race.size}
                </Text>
              )}
            </View>
            <View style={styles.chips}>
              {race.major && <Text style={[styles.chip, styles.chipMajor]}>세계 메이저</Text>}
              {distChips(race).map((c) => (
                <Text key={c} style={styles.chip}>
                  {c}
                </Text>
              ))}
              {!!race.timing?.length && <Text style={[styles.chip, styles.chipTiming]}>계측</Text>}
            </View>
          </View>
          <DateTile race={race} />
        </View>

        <View style={styles.foot}>
          {race.cancelled ? (
            <Text style={[styles.status, { color: colors.cancelText }]}>대회취소</Text>
          ) : status ? (
            <Text style={[styles.status, { color: STATUS_COLOR[status.kind] }]}>{STATUS_SHORT[status.kind]}</Text>
          ) : (
            <Text style={[styles.status, { color: colors.textMuted }]}>
              {race.kind === 'past' ? '대회종료' : ovs ? '해외대회' : '접수정보'}
            </Text>
          )}
          <Text style={styles.period} numberOfLines={1}>
            {race.registration
              ? `${shortDate(race.registration.start, false)} ~ ${shortDate(race.registration.end, false)}`
              : race.kind === 'past'
                ? '기록은 계측사에서 확인'
                : ovs
                  ? (race.note ?? '공식 홈페이지에서 확인')
                  : '공식 홈페이지에서 확인'}
          </Text>
          <Pressable
            onPress={() => toggleFavorite(race.id)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={favorite ? '관심 대회 해제' : '관심 대회 추가'}
          >
            <Ionicons
              name={favorite ? 'heart' : 'heart-outline'}
              size={24}
              color={favorite ? colors.heart : colors.textMuted}
            />
          </Pressable>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, paddingHorizontal: 18, paddingTop: 18 },
  cardFloat: { borderRadius: 18, ...shadow },
  body: { flexDirection: 'row', gap: 14 },
  info: { flex: 1, gap: 6 },
  name: { fontSize: 17, fontWeight: '700', color: colors.text, lineHeight: 23 },
  cancelled: { textDecorationLine: 'line-through', color: colors.textMuted },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  meta: { flexShrink: 1, fontSize: 14, color: colors.textSub },
  metaDate: { flexShrink: 0, fontSize: 14, color: colors.textSub },
  metaLight: { flex: 1, minWidth: 0, fontSize: 13, color: colors.textMuted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 2 },
  chip: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSub,
    backgroundColor: colors.chip,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
  },
  chipMajor: { color: colors.major, backgroundColor: colors.beforeBg },
  chipTiming: { color: colors.brand, backgroundColor: colors.brandSoft },
  tile: {
    width: 84,
    minHeight: 96,
    paddingTop: 16,
    paddingBottom: 8,
    alignSelf: 'flex-start',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileMonth: { fontSize: 12, fontWeight: '700' },
  tileDay: { fontSize: 30, fontWeight: '800', lineHeight: 34 },
  tileWd: { fontSize: 11, fontWeight: '600' },
  tileDd: {
    position: 'absolute',
    top: -6,
    right: -6,
    fontSize: 10,
    fontWeight: '800',
    color: '#fff',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden',
  },
  foot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    paddingVertical: 13,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  status: { fontSize: 14, fontWeight: '700' },
  period: { flex: 1, fontSize: 14, color: colors.textSub },
});
