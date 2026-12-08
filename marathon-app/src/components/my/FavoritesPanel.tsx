import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { RaceCard } from '@/components/RaceCard';
import { findRace, type Race, todayKST, useRaceData } from '@/data/races';
import { registrationStatus } from '@/lib/date';
import { useFavorites } from '@/lib/favorites';
import { alertSettings, fmtAlertTime, upcomingAlerts } from '@/lib/raceAlerts';
import { colors } from '@/lib/theme';
import { Card, Empty, SectionTitle } from './common';

// 웹앱(아이폰 홈 화면 앱)은 휴대폰 알림을 보낼 수 없어 알림 안내를 빼고 보여 준다
const IS_WEB = Platform.OS === 'web';

export function FavoritesPanel() {
  const updated = useRaceData();
  const favorites = useFavorites();
  const settings = alertSettings.use();
  const today = todayKST();

  const races = useMemo(
    () =>
      [...favorites]
        .map((id) => findRace(id))
        .filter((r): r is Race => !!r)
        .sort((a, b) => a.date.localeCompare(b.date)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [favorites, updated],
  );
  const upcoming = races.filter((r) => r.date >= today);
  const past = races.filter((r) => r.date < today).reverse();
  const open = upcoming.filter((r) => r.registration && ['open', 'urgent'].includes(registrationStatus(r.registration).kind));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const alerts = useMemo(() => upcomingAlerts(favorites), [favorites, updated, settings]);

  if (!races.length) {
    return (
      <Empty
        icon="heart-circle"
        title="관심 대회를 저장해 보세요"
        sub={IS_WEB ? '대회 카드의 ♡를 누르면 여기에 모여요.' : '대회 카드의 ♡를 누르면 여기에 모이고,\n접수 시작·마감 알림을 받을 수 있어요.'}
        action="대회 둘러보기"
        onAction={() => router.navigate('/races')}
      />
    );
  }

  return (
    <View style={{ gap: 12 }}>
      <Card style={st.stats}>
        {(
          [
            ['다가오는 대회', upcoming.length],
            ['지금 접수중', open.length],
            IS_WEB ? ['지난 대회', past.length] : ['예약된 알림', alerts.length],
          ] as const
        ).map(([l, n], i) => (
          <View key={l} style={[st.stat, i > 0 && st.statLine]}>
            <Text style={st.statNum}>{n}</Text>
            <Text style={st.statLabel}>{l}</Text>
          </View>
        ))}
      </Card>

      {!IS_WEB && (
        <Pressable onPress={() => router.push('/settings')}>
          <Card style={st.alert}>
            <Ionicons name={settings.on ? 'notifications' : 'notifications-off'} size={22} color={settings.on ? colors.brand : colors.textMuted} />
            <View style={{ flex: 1 }}>
              <Text style={st.alertTitle}>
                {!settings.on ? '대회 알림이 꺼져 있어요' : alerts.length ? `다음 알림: ${alerts[0].title}` : '예약할 알림이 없어요'}
              </Text>
              <Text style={st.alertSub} numberOfLines={1}>
                {settings.on && alerts.length
                  ? `${fmtAlertTime(alerts[0].at)} · ${findRace(alerts[0].raceId)?.name ?? ''}`
                  : '접수 시작·마감, 대회 전날 알림 설정'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </Card>
        </Pressable>
      )}

      <SectionTitle title={`관심 대회 ${upcoming.length}`} />
      {upcoming.length ? (
        upcoming.map((r) => <RaceCard key={r.id} race={r} favorite />)
      ) : (
        <Text style={st.muted}>다가오는 관심 대회가 없어요.</Text>
      )}
      {!!past.length && (
        <>
          <SectionTitle title={`지난 관심 대회 ${past.length}`} />
          {past.slice(0, 10).map((r) => (
            <RaceCard key={r.id} race={r} favorite />
          ))}
        </>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  stats: { flexDirection: 'row', paddingVertical: 16 },
  stat: { flex: 1, alignItems: 'center', gap: 4 },
  statLine: { borderLeftWidth: 1, borderLeftColor: colors.line },
  statNum: { fontSize: 24, fontWeight: '900', color: colors.brand },
  statLabel: { fontSize: 13, color: colors.textSub },
  alert: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  alertTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  alertSub: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  muted: { fontSize: 14, color: colors.textMuted },
});
