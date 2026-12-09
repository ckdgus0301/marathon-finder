import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { DistTags } from '@/components/DistTags';
import { StatusBadge } from '@/components/StatusBadge';
import { findRace, type Race, sourceName, useRaceData } from '@/data/races';
import { addToCalendar } from '@/lib/calendar';
import { daysUntil, ddayLabel, formatDate, registrationStatus } from '@/lib/date';
import {
  alertPermission,
  alertSettings,
  fmtAlertTime,
  isReopened,
  normTime,
  plannedFor,
  regTimeStore,
  reopenStore,
  setRegTime,
  regTimeOf,
} from '@/lib/raceAlerts';
import { recordStore } from '@/lib/records';
import { FORECAST_DAYS, raceGeo, useRaceWeather } from '@/lib/weather';
import { addFavorite, toggleFavorite, useFavorites } from '@/lib/favorites';
import { colors, shadow } from '@/lib/theme';

const TIME_CHOICES = ['09:00', '10:00', '11:00', '13:00', '14:00'];

/** 접수 정각 알림: 접수 시작 시각을 정하면 10분 전·정각에 알린다 (휴대폰 앱) */
function RegTimeCard({ race, favorite }: { race: Race; favorite: boolean }) {
  const times = regTimeStore.use();
  const [custom, setCustom] = useState('');
  const reg = race.registration;
  if (Platform.OS === 'web' || race.kind !== 'dom' || !reg || daysUntil(reg.start) < 0) return null;
  const mine = times[race.id];
  const cur = mine ?? reg.time;
  const pick = (t?: string) => {
    setRegTime(race.id, t);
    if (!t) return;
    if (!favorite) addFavorite(race.id);
    const s = alertSettings.get();
    if (!s.on || !s.regStart) {
      Alert.alert('접수 알림이 꺼져 있어요', '알림·설정에서 관심 대회 알림과 접수 시작 알림을 켜야 정각 알림이 와요.');
      return;
    }
    alertPermission(true).then((ok) => {
      if (!ok) Alert.alert('알림 권한이 필요해요', '휴대폰 설정 → 애플리케이션 → 42.195 → 알림을 허용해 주세요.');
    });
  };
  return (
    <View style={[styles.card, { gap: 10 }]}>
      <Text style={styles.cardTitle}>⏰ 접수 정각 알림</Text>
      <Text style={styles.rowText}>
        {cur
          ? `${formatDate(reg.start)} ${cur} 접수 시작 → 10분 전과 정각에 알려 드려요.`
          : '접수 시작 시각을 정하면 10분 전과 정각에 알려 드려요. 인기 대회는 몇 분 만에 마감될 수 있어요.'}
      </Text>
      {!!reg.time && !mine && <Text style={styles.src}>공지된 시각이에요. 바뀌었다면 아래에서 고쳐 주세요.</Text>}
      <View style={styles.chips}>
        {TIME_CHOICES.map((t) => (
          <Pressable key={t} style={[styles.chip, cur === t && styles.chipOn]} onPress={() => pick(t)}>
            <Text style={[styles.chipText, cur === t && { color: '#fff' }]}>{t}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.timeRow}>
        <TextInput
          style={styles.timeInput}
          value={custom}
          onChangeText={setCustom}
          placeholder="직접 입력 (예: 10:30)"
          placeholderTextColor="#B4BAC3"
          keyboardType="numbers-and-punctuation"
          maxLength={5}
        />
        <Pressable
          style={styles.timeBtn}
          onPress={() => {
            const t = normTime(custom);
            if (!t) return Alert.alert('시각을 10:30처럼 입력해 주세요');
            pick(t);
            setCustom('');
          }}
        >
          <Text style={styles.timeBtnText}>설정</Text>
        </Pressable>
        {!!mine && (
          <Pressable style={styles.timeBtn} onPress={() => pick(undefined)}>
            <Text style={styles.timeBtnText}>지우기</Text>
          </Pressable>
        )}
      </View>
      {!favorite && <Text style={styles.src}>시각을 고르면 관심 대회로 저장되고 알림이 예약돼요.</Text>}
    </View>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.rowValue}>
        {typeof children === 'string' ? <Text style={styles.rowText}>{children}</Text> : children}
      </View>
    </View>
  );
}

function Button({
  label,
  onPress,
  filled,
}: {
  label: string;
  onPress: () => void;
  filled?: boolean;
}) {
  return (
    <Pressable style={[styles.button, filled ? styles.buttonFill : styles.buttonOutline]} onPress={onPress}>
      <Text style={[styles.buttonText, !filled && styles.buttonTextOutline]}>{label}</Text>
    </Pressable>
  );
}

function WeatherCard({ race }: { race: Race }) {
  const { loading, data } = useRaceWeather(race);
  const n = daysUntil(race.date);
  const geo = raceGeo(race);
  if (n < 0 || !geo) return null;
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>대회일 날씨</Text>
      {n >= FORECAST_DAYS ? (
        <Text style={styles.muted}>대회 {FORECAST_DAYS}일 전부터 예보가 보여요. (D-{n})</Text>
      ) : loading ? (
        <Text style={styles.muted}>예보를 불러오는 중…</Text>
      ) : !data ? (
        <Text style={styles.muted}>지금은 예보를 불러올 수 없어요.</Text>
      ) : (
        <>
          <View style={styles.wxRow}>
            <Ionicons name={data.icon as keyof typeof Ionicons.glyphMap} size={40} color={colors.brand} />
            <View style={{ flex: 1 }}>
              <Text style={styles.wxMain}>
                {data.text} · {data.tMin}° ~ {data.tMax}°
              </Text>
              <Text style={styles.wxSub}>
                아침 8시 체감 {data.feels}° · 강수확률 {data.rain}% · 바람 {data.wind}m/s
              </Text>
            </View>
          </View>
          <Text style={styles.notes}>👕 {data.tip}</Text>
          <Text style={styles.src}>
            {geo.exact ? '대회장' : `${race.region} 중심`} 기준 예보 · 날짜가 가까울수록 정확해요 · 날씨 데이터 Open-Meteo.com (CC BY 4.0)
          </Text>
        </>
      )}
    </View>
  );
}

function AlertInfo({ race, favorite }: { race: Race; favorite: boolean }) {
  const settings = alertSettings.use();
  // 웹앱(아이폰 홈 화면 앱)은 휴대폰 알림을 보낼 수 없어 알림 안내를 숨긴다
  if (Platform.OS === 'web' || race.kind === 'past' || daysUntil(race.date) < 0) return null;
  const list = favorite && settings.on ? plannedFor(race, settings) : [];
  return (
    <Pressable style={[styles.card, styles.alertCard]} onPress={() => router.push('/settings')}>
      <Ionicons name={list.length ? 'notifications' : 'notifications-outline'} size={22} color={list.length ? colors.brand : colors.textMuted} />
      <View style={{ flex: 1 }}>
        {!favorite ? (
          <Text style={styles.rowText}>관심 대회로 추가하면 접수 시작·마감과 대회 전날 알림을 받아요.</Text>
        ) : !settings.on ? (
          <Text style={styles.rowText}>대회 알림이 꺼져 있어요. 눌러서 켤 수 있어요.</Text>
        ) : list.length ? (
          list.map((a) => (
            <Text key={a.id} style={styles.rowText}>
              {fmtAlertTime(a.at)} · {a.title}
            </Text>
          ))
        ) : (
          <Text style={styles.rowText}>남은 알림이 없어요.</Text>
        )}
      </View>
    </Pressable>
  );
}

const naverSearch = (q: string) => `https://search.naver.com/search.naver?query=${encodeURIComponent(q)}`;

/** 신청 페이지: 공식 홈페이지 → 대회 안내 페이지 → 접수 검색 순 */
const applyUrl = (race: Race) =>
  race.homepage ?? race.ref ?? naverSearch(`${race.name} ${race.kind === 'ovs' ? race.date.slice(0, 4) + ' 신청' : '접수'}`);

function applyLabel(race: Race) {
  const base = race.homepage || race.ref ? '🏁 앱에서 대회 신청하기' : '🏁 접수 페이지 찾아 신청하기';
  if (race.kind !== 'dom' || !race.registration) return base;
  const s = registrationStatus(race.registration).kind;
  if (s === 'closed') return '🏁 공식 홈페이지 보기 (접수 마감)';
  if (s === 'before') return '🏁 신청 페이지 미리 보기 (접수 전)';
  return base;
}
const naverMap = (q: string) => `https://map.naver.com/p/search/${encodeURIComponent(q)}`;

export default function RaceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  useRaceData();
  const race = findRace(id);
  const favorites = useFavorites();
  const records = recordStore.use();
  const reopened = reopenStore.use();

  if (!race) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>대회 정보를 찾을 수 없습니다.</Text>
      </View>
    );
  }

  const favorite = favorites.has(race.id);
  const myRecord = records.find((r) => r.raceId === race.id);
  const ovs = race.kind === 'ovs';
  const past = race.kind === 'past';
  const dd = ddayLabel(race.date);
  const place = race.location ?? (ovs ? race.city : undefined);
  const mapQuery = race.location ? `${race.region ?? ''} ${race.location}`.trim() : undefined;

  const shareText = [
    race.name,
    `${formatDate(race.date, true)}${place ? ` · ${place}` : ''}`,
    `종목: ${race.dist}`,
    race.registration ? `접수: ${race.registration.start} ~ ${race.registration.end}` : '',
    race.homepage ?? '',
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: ovs ? '해외 대회' : past ? '지난 대회' : '대회 정보' }} />

      <View style={styles.card}>
        <View style={styles.badgeRow}>
          <Text style={[styles.dd, dd === '종료' && styles.ddPast]}>{dd}</Text>
          {race.kind === 'dom' && race.registration && <StatusBadge registration={race.registration} />}
        </View>
        <Text style={[styles.title, race.cancelled && styles.cancelled]}>{race.name}</Text>
        {race.cancelled && (
          <Text style={styles.cx}>⚠ 취소로 표시한 출처가 있습니다. 공식 공지를 꼭 확인하세요.</Text>
        )}
        <DistTags tags={race.tags} major={race.major} />

        <View style={styles.rows}>
          <Row label="일정">{formatDate(race.date, true)}</Row>
          <Row label={ovs ? '도시' : '장소'}>
            <Text style={styles.rowText}>
              {ovs ? `${race.continent} · ${race.city}` : place ?? `${race.region} (상세 장소 미확인)`}
            </Text>
            {mapQuery && (
              <Pressable onPress={() => Linking.openURL(naverMap(mapQuery))}>
                <Text style={styles.link}>지도에서 보기 ›</Text>
              </Pressable>
            )}
          </Row>
          {!ovs && <Row label="지역">{race.region ?? '-'}</Row>}
          <Row label="코스">{race.dist}</Row>
          {!ovs && !past && (
            <Row label="접수기간">
              {race.registration
                ? `${formatDate(race.registration.start)}${regTimeOf(race) ? ` ${regTimeOf(race)}` : ''} ~ ${formatDate(race.registration.end)}`
                : '공식 홈페이지에서 확인'}
            </Row>
          )}
          {isReopened(race, reopened[race.id]) && (
            <Text style={styles.reopen}>🔔 추가 접수가 열렸어요! (~{formatDate(race.registration!.end)})</Text>
          )}
          {!ovs && !past && <Row label="참가비">{race.fee ?? '공식 홈페이지에서 확인'}</Row>}
          {race.organizer && <Row label="주최">{race.organizer}</Row>}
          {race.size && <Row label="규모">{race.size}</Row>}
          {race.note && (
            <Row label="참고">
              <Text style={[styles.rowText, { color: colors.warn }]}>{race.note}</Text>
            </Row>
          )}
        </View>
      </View>

      <WeatherCard race={race} />
      <RegTimeCard race={race} favorite={favorite} />
      <AlertInfo race={race} favorite={favorite} />

      {!past && race.homepage && (
        <Text style={styles.src}>대회 요강·코스·기념품 등 자세한 안내는 공식 홈페이지에서 확인하세요.</Text>
      )}

      {!!race.timing?.length && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>✓ 계측 · 기록 조회</Text>
          {race.timing.map((t) => (
            <Pressable key={t.url} onPress={() => Linking.openURL(t.url)}>
              <Text style={styles.link}>{t.site}에서 기록 조회 ›</Text>
            </Pressable>
          ))}
        </View>
      )}

      <Button
        filled={!favorite}
        label={favorite ? '♥ 관심 대회 해제' : '♡ 관심 대회 추가'}
        onPress={() => toggleFavorite(race.id)}
      />
      {!past && !race.cancelled && (
        <Button
          filled
          label={applyLabel(race)}
          onPress={() =>
            router.push({ pathname: '/apply', params: { url: applyUrl(race), name: race.name } })
          }
        />
      )}
      {race.homepage && (past || race.cancelled) && (
        <Button label="공식 홈페이지 ›" onPress={() => Linking.openURL(race.homepage!)} />
      )}
      <Button
        label={past ? '결과·후기 검색 ›' : '접수·요강 검색 ›'}
        onPress={() => Linking.openURL(naverSearch(ovs ? `${race.name} ${race.date.slice(0, 4)}` : race.name))}
      />
      {!past && (
        <View style={styles.btnRow}>
          <View style={{ flex: 1 }}>
            <Button
              label="📅 대회일 캘린더"
              onPress={() =>
                addToCalendar({
                  title: race.name,
                  date: race.date,
                  location: place,
                  details: [`종목: ${race.dist}`, race.homepage ?? ''].filter(Boolean).join('\n'),
                })
              }
            />
          </View>
          {race.registration && daysUntil(race.registration.end) >= 0 && (
            <View style={{ flex: 1 }}>
              <Button
                label="📅 접수기간 캘린더"
                onPress={() =>
                  addToCalendar({
                    title: `[접수] ${race.name}`,
                    date: race.registration!.start,
                    endDate: race.registration!.end,
                    details: race.homepage,
                  })
                }
              />
            </View>
          )}
        </View>
      )}
      {!past && !race.cancelled && race.tags.some((t) => t !== 'etc') && daysUntil(race.date) > 7 && (
        <Button
          label="🏃 이 대회로 훈련 계획 만들기"
          onPress={() => router.push({ pathname: '/plan-setup', params: { raceId: race.id } })}
        />
      )}
      {daysUntil(race.date) <= 0 && (
        <Button
          label={myRecord ? '🏅 내 기록 보기·수정' : '🏅 내 완주 기록 남기기'}
          onPress={() =>
            router.push({ pathname: '/record-edit', params: myRecord ? { id: myRecord.id } : { raceId: race.id } })
          }
        />
      )}
      <Button label="공유하기" onPress={() => Share.share({ message: shareText }).catch(() => {})} />

      {!!race.src?.length && (
        <Text style={styles.src}>출처: {race.src.map(sourceName).join(' · ')}</Text>
      )}
      <Text style={styles.src}>
        일정·장소·참가비는 바뀔 수 있습니다. 참가 전 반드시 주최 측 공식 안내를 확인하세요.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 18,
    gap: 8,
    ...shadow,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  dd: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.brand,
    backgroundColor: colors.brandSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  ddPast: { color: colors.textSub, backgroundColor: colors.chip },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  cancelled: { textDecorationLine: 'line-through', opacity: 0.7 },
  cx: { fontSize: 13, fontWeight: '600', color: colors.cancelText },
  rows: { marginTop: 4 },
  row: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  rowLabel: { width: 72, fontSize: 14, color: colors.textMuted },
  rowValue: { flex: 1, gap: 4 },
  rowText: { fontSize: 14, color: colors.text, lineHeight: 20 },
  link: { fontSize: 14, color: colors.brand, fontWeight: '600', paddingVertical: 2 },
  notes: { fontSize: 14, color: colors.textSub, lineHeight: 21 },
  button: { borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  buttonFill: { backgroundColor: colors.brand },
  buttonOutline: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.brand },
  buttonText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  buttonTextOutline: { color: colors.brand },
  src: { fontSize: 12, color: colors.textMuted, lineHeight: 18 },
  muted: { fontSize: 14, color: colors.textMuted },
  wxRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  wxMain: { fontSize: 17, fontWeight: '800', color: colors.text },
  wxSub: { fontSize: 13, color: colors.textSub, marginTop: 2 },
  alertCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  btnRow: { flexDirection: 'row', gap: 10 },
  reopen: { fontSize: 14, fontWeight: '800', color: colors.heart, marginTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 18, backgroundColor: colors.chip },
  chipOn: { backgroundColor: colors.brand },
  chipText: { fontSize: 14, fontWeight: '700', color: colors.textSub },
  timeRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  timeInput: { flex: 1, height: 42, borderRadius: 10, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, fontSize: 15, color: colors.text, backgroundColor: colors.bg },
  timeBtn: { height: 42, paddingHorizontal: 14, borderRadius: 10, backgroundColor: colors.brandSoft, justifyContent: 'center' },
  timeBtnText: { fontSize: 14, fontWeight: '700', color: colors.brand },
});
