// 화면용 훈련 계획: 페이스 기준(목표 기록 또는 내 기록으로 예상) + 빠진 훈련 반영 조정까지 한 번에
import { useMemo } from 'react';
import { todayKST } from '@/data/races';
import { adjustForMissed, buildWeeks, doneStore, fmtZone, paceBasis, paceZones, planStore } from '@/lib/plan';
import { recordStore } from '@/lib/records';

export function usePlanView() {
  const plan = planStore.use();
  const done = doneStore.use();
  const records = recordStore.use();
  const today = todayKST();
  return useMemo(() => {
    if (!plan) return null;
    const basis = paceBasis(plan, records);
    const zones = basis ? paceZones(plan.dist, basis.sec) : null;
    const easy = zones?.find((z) => z.key === 'easy');
    const { weeks, adjust } = adjustForMissed(buildWeeks(plan, basis), done, today, easy ? ` · ${fmtZone(easy)}/km` : '');
    return { plan, done, basis, zones, weeks, adjust };
  }, [plan, done, records, today]);
}
