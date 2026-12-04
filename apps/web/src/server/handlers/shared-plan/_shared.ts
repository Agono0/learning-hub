/**
 * Helpers shared by the shared-plan viewer handlers (19.14) — not a route.
 */
import { dayKey } from '@learning-hub/core'
import type { PlanSnapshot } from '@learning-hub/core/share/plan-view'
import type { WeeklyPlan } from '@learning-hub/core/study-plan'
import type { StudyPlanRow } from '@learning-hub/db'

/**
 * The owner's saved weekly template as the snapshot a viewer's payload is built from. A viewer sees
 * the last publish, never a live edit (PLN-230 rule 4), so this reads the stored row and nothing else.
 *
 * The template carries no exam date, no course name and no completion count, so those are null or
 * zero here rather than guessed from the task list: the payload then says `no-coverage-data` and the
 * page does not claim progress the owner never published.
 */
export function planSnapshot(saved: StudyPlanRow): PlanSnapshot {
  const plan = saved.plan as unknown as WeeklyPlan
  const blocks = Array.isArray(plan?.blocks) ? plan.blocks : []
  return {
    planId: String(saved.id),
    publishedAt: Date.parse(saved.updatedAt) || Date.now(),
    title: 'Study plan',
    courseName: null,
    examDate: null,
    blocks: blocks.map((b) => ({ title: b.label, dailyTarget: b.minutes })),
    completion: { done: 0, total: 0 },
    coverage: { covered: 0, total: 0 },
  }
}

/** The viewer's local day, from the client's `tz` (getTimezoneOffset), for days-remaining. */
export function todayFrom(req: Request): string {
  const tz = Number(new URL(req.url).searchParams.get('tz'))
  const offset = Number.isFinite(tz) ? Math.max(-840, Math.min(840, tz)) : 0
  return dayKey(new Date(), offset)
}
