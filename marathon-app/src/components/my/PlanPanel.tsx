import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { todayKST } from '@/data/races';
import { daysUntil, formatDate, shortDate, WEEKDAYS } from '@/lib/date';
import { fmtTime } from '@/lib/calc';
import {
  clearPlan,
  currentWeekIndex,
  fmtZone,
  LEVELS,
  type PaceBasis,
  type PaceZone,
  PLAN_DISTS,
  SESSION_COLOR,
  SESSION_LABEL,
  type Session,
  toggleDone,
} from '@/lib/plan';
import { usePlanView } from '@/lib/planView';
import { colors } from '@/lib/theme';
import { Card, Empty, MainButton, SectionTitle } from './common';

/** 내 훈련 페이스: 목표 기록 또는 내 완주 기록으로 예상한 구간별 페이스 */
function PaceCard({ basis, zones }: { basis: PaceBasis | null; zones: PaceZone[] | null }) {
  if (!basis || !zones) {
    return (
      <Pressable style={[st.paceEmpty]} onPress={() => router.push('/plan-setup')}>
        <Ionicons name="speedometer-outline" size={22} color={colors.brand} />
        <Text style={st.paceEmptyText}>
          목표 기록을 넣거나 완주 기록을 남기면 훈련마다 맞춤 페이스를 알려 드려요.
        </Text>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </Pressable>
    );
  }
  return (
    <Card style={{ gap: 4 }}>
      <Text style={st.paceTitle}>내 훈련 페이스</Text>
      <Text style={st.paceBasis}>{basis.label}</Text>
      {zones.map((z) => (
        <View key={z.key} style={st.zone}>
          <View style={[st.zoneDot, { backgroundColor: SESSION_COLOR[z.key] }]} />
          <View style={{ flex: 1 }}>
            <Text style={st.zoneLabel}>{z.label}</Text>
            <Text style={st.zoneDesc}>{z.desc}</Text>
          </View>
          <Text style={st.zonePace}>{fmtZone(z)}/km</Text>
        </View>
      ))}
    </Card>
  );
}

function SessionRow({ x, done }: { x: Session; done: boolean }) {
  const today = todayKST();
  const d = new Date(`${x.date}T00:00:00`);
  const isToday = x.date === today;
  return (
    <Pressable style={[st.row, isToday && st.rowToday]} onPress={() => toggleDone(x.id)}>
      <View style={st.day}>
        <Text style={[st.dayWd, isToday && { color: colors.brand }]}>{WEEKDAYS[d.getDay()]}</Text>
        <Text style={st.dayNum}>{d.getDate()}</Text>
      </View>
      <View style={[st.bar, { backgroundColor: SESSION_COLOR[x.type] }]} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={st.titleRow}>
          <Text style={[st.rowTitle, done && st.doneText]}>
            {SESSION_LABEL[x.type]} {x.km}km
          </Text>
          {x.adj && <Text style={st.adjTag}>조정{x.orig ? ` (원래 ${x.orig}km)` : ''}</Text>}
        </View>
        <Text style={st.rowDesc}>{x.desc}</Text>
      </View>
      <Ionicons
        name={done ? 'checkmark-circle' : 'ellipse-outline'}
        size={26}
        color={done ? colors.brand : '#C5CAD1'}
      />
    </Pressable>
  );
}

export function PlanPanel() {
  const view = usePlanView();
  const [sel, setSel] = useState<number | null>(null);

  if (!view) {
    return (
      <Empty
        icon="barbell"
        title="대회까지 훈련 계획을 세워 보세요"
        sub={'목표 대회와 수준을 고르면\n대회일까지 주별 훈련표를 만들어 드려요.'}
        action="훈련 계획 만들기"
        onAction={() => router.push('/plan-setup')}
      />
    );
  }

  const { plan, done, weeks, basis, zones, adjust } = view;
  const cur = currentWeekIndex(weeks);
  const wi = sel ?? cur;
  const week = weeks[wi];
  const n = daysUntil(plan.raceDate);
  const all = weeks.flatMap((w) => w.sessions).filter((x) => x.type !== 'race');
  const pastSessions = all.filter((x) => x.date <= todayKST());
  const doneCount = all.filter((x) => done.includes(x.id)).length;
  const distLabel = PLAN_DISTS.find((d) => d[0] === plan.dist)?.[1];
  const levelLabel = LEVELS.find((l) => l[0] === plan.level)?.[1];

  return (
    <View style={{ gap: 12 }}>
      <Card style={{ gap: 10 }}>
        <View style={st.headRow}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={st.goal} numberOfLines={2}>
              {plan.raceName}
            </Text>
            <Text style={st.goalSub}>
              {formatDate(plan.raceDate, true)} · {distLabel} · {levelLabel} · 주 {plan.days}회
              {plan.targetSec ? ` · 목표 ${fmtTime(plan.targetSec)}` : ''}
            </Text>
          </View>
          <Text style={st.dday}>{n > 0 ? `D-${n}` : n === 0 ? 'D-DAY' : '완료'}</Text>
        </View>
        <View style={st.progress}>
          <View style={[st.progressFill, { width: `${all.length ? (doneCount / all.length) * 100 : 0}%` }]} />
        </View>
        <Text style={st.goalSub}>
          완료 {doneCount} / 전체 {all.length}회 · 지난 훈련 중 {pastSessions.length ? Math.round((pastSessions.filter((x) => done.includes(x.id)).length / pastSessions.length) * 100) : 0}% 실천
        </Text>
        {!!weeks.length && todayKST() < weeks[0].start && (
          <Text style={st.startNote}>
            본격적인 훈련은 {formatDate(weeks[0].start)}부터 시작해요(대회 {weeks.length}주 전). 그 전에는 주 2~3회 가볍게 달리며 몸을
            만들어 두세요.
          </Text>
        )}
      </Card>

      <PaceCard basis={basis} zones={zones} />

      {week && (
        <>
          <View style={st.weekNav}>
            <Pressable disabled={wi === 0} onPress={() => setSel(wi - 1)} hitSlop={10}>
              <Ionicons name="chevron-back" size={24} color={wi === 0 ? '#D0D4DA' : colors.text} />
            </Pressable>
            <Pressable style={{ alignItems: 'center' }} onPress={() => setSel(null)}>
              <Text style={st.weekTitle}>
                {week.no}주차 · {week.phase}
                {wi === cur ? ' (이번 주)' : ''}
              </Text>
              <Text style={st.weekSub}>
                {shortDate(week.start, false)} ~ · 약 {week.km}km
              </Text>
            </Pressable>
            <Pressable disabled={wi === weeks.length - 1} onPress={() => setSel(wi + 1)} hitSlop={10}>
              <Ionicons name="chevron-forward" size={24} color={wi === weeks.length - 1 ? '#D0D4DA' : colors.text} />
            </Pressable>
          </View>
          {adjust && adjust.weekNo === week.no && (
            <View style={st.adjCard}>
              <Ionicons name="git-compare-outline" size={20} color={colors.warn} />
              <Text style={st.adjText}>{adjust.note} 무리하지 말고 다시 흐름을 만들어요.</Text>
            </View>
          )}
          <Card style={{ paddingVertical: 6 }}>
            {week.sessions.map((x) => (
              <SessionRow key={x.id} x={x} done={done.includes(x.id)} />
            ))}
            <Text style={st.rest}>
              나머지 요일은 쉬거나 가벼운 걷기·스트레칭을 하세요. 칸을 누르면 완료 표시가 돼요.
              {done.length ? '' : ' 완료 표시를 하면 빠뜨린 훈련에 맞춰 다음 주 계획을 자동으로 조정해 드려요.'}
            </Text>
          </Card>
        </>
      )}

      <SectionTitle title="전체 일정" />
      <Card style={{ paddingVertical: 6 }}>
        {weeks.map((w, i) => (
          <Pressable key={w.start} style={[st.wRow, i === wi && st.wRowOn]} onPress={() => setSel(i)}>
            <Text style={[st.wNo, i === cur && { color: colors.brand }]}>{w.no}주</Text>
            <Text style={st.wPhase}>{w.phase}</Text>
            <Text style={st.wKm}>{w.km}km</Text>
            <Text style={st.wDone}>
              {w.sessions.filter((x) => done.includes(x.id)).length}/{w.sessions.length}
            </Text>
          </Pressable>
        ))}
      </Card>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <MainButton outline label="계획 수정" icon="create-outline" onPress={() => router.push('/plan-setup')} />
        </View>
        <View style={{ flex: 1 }}>
          <MainButton
            outline
            label="계획 삭제"
            icon="trash-outline"
            onPress={() =>
              Alert.alert('훈련 계획 삭제', '계획과 완료 표시가 모두 지워져요.', [
                { text: '취소', style: 'cancel' },
                { text: '삭제', style: 'destructive', onPress: clearPlan },
              ])
            }
          />
        </View>
      </View>
      <Text style={st.note}>
        일반적인 훈련 원칙(점진적 증가, 4주마다 회복, 대회 전 거리 줄이기)으로 만든 참고용 계획이에요. 통증이 있으면 쉬고,
        건강에 이상이 있으면 전문가와 상의하세요.
      </Text>
    </View>
  );
}

const st = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  goal: { fontSize: 17, fontWeight: '800', color: colors.text },
  goalSub: { fontSize: 13, color: colors.textSub },
  dday: { fontSize: 22, fontWeight: '900', color: colors.brand },
  progress: { height: 8, borderRadius: 4, backgroundColor: colors.chip, overflow: 'hidden' },
  progressFill: { height: 8, backgroundColor: colors.brand },
  weekNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
  weekTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  weekSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 4, borderRadius: 12 },
  rowToday: { backgroundColor: colors.brandSoft },
  day: { width: 30, alignItems: 'center' },
  dayWd: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  dayNum: { fontSize: 17, fontWeight: '800', color: colors.text },
  bar: { width: 4, alignSelf: 'stretch', borderRadius: 2 },
  rowTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  doneText: { color: colors.textMuted, textDecorationLine: 'line-through' },
  rowDesc: { fontSize: 13, color: colors.textSub, lineHeight: 18 },
  rest: { fontSize: 12, color: colors.textMuted, paddingHorizontal: 4, paddingVertical: 10, lineHeight: 17 },
  wRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, paddingHorizontal: 6, borderRadius: 10 },
  wRowOn: { backgroundColor: colors.chip },
  wNo: { width: 46, fontSize: 14, fontWeight: '800', color: colors.text },
  wPhase: { flex: 1, fontSize: 14, color: colors.textSub },
  wKm: { width: 56, fontSize: 14, color: colors.text, textAlign: 'right' },
  wDone: { width: 50, fontSize: 13, color: colors.textMuted, textAlign: 'right' },
  note: { fontSize: 12, color: colors.textMuted, lineHeight: 18 },
  startNote: { fontSize: 13, color: colors.brand, lineHeight: 19, fontWeight: '600' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  adjTag: { fontSize: 11, fontWeight: '800', color: colors.warn, backgroundColor: '#FFF4E6', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  adjCard: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: '#FFF4E6', borderRadius: 14, padding: 14 },
  adjText: { flex: 1, fontSize: 13, lineHeight: 19, color: colors.warn, fontWeight: '600' },
  paceEmpty: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.brandSoft, borderRadius: 14, padding: 14 },
  paceEmptyText: { flex: 1, fontSize: 13, lineHeight: 19, color: colors.brand, fontWeight: '600' },
  paceTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  paceBasis: { fontSize: 12, color: colors.textMuted, marginBottom: 6 },
  zone: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7 },
  zoneDot: { width: 10, height: 10, borderRadius: 5 },
  zoneLabel: { fontSize: 14, fontWeight: '700', color: colors.text },
  zoneDesc: { fontSize: 12, color: colors.textMuted },
  zonePace: { fontSize: 14, fontWeight: '800', color: colors.text },
});
