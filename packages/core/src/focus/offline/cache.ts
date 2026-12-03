/**
 * Offline scenes and plan data (spec 08 file 23, AMB-2302). Scenes cached,
 * two days of plan, and an age note once the plan is stale.
 */

/** Rule 6: the per device cache budget. */
export const CACHE_BUDGET_MB = 24

/** Rule 2: days of plan kept. */
export const PLAN_CACHE_DAYS = 2

/** Rule 3: plan older than this is shown with an age note and never used for suggestions. */
export const PLAN_STALE_HOURS = 12

export interface CachedPlan {
  days: string[]
  fetchedAtMs: number
}

export function cachePlan(days: string[], fetchedAtMs: number): CachedPlan {
  return { days: days.slice(0, PLAN_CACHE_DAYS), fetchedAtMs }
}

/** Rule 3: stale plan keeps its note and loses its suggestions. */
export function planState(
  plan: CachedPlan,
  nowMs: number,
): { stale: boolean; note: string | null; suggestions: boolean } {
  const hours = (nowMs - plan.fetchedAtMs) / 3_600_000
  const stale = hours > PLAN_STALE_HOURS
  return {
    stale,
    note: stale ? 'This plan was fetched a while ago.' : null,
    suggestions: !stale,
  }
}

/** Rule 4: a scene whose image is not cached falls back to its gradient, said once. */
export function sceneFallback(
  imageCached: boolean,
  alreadySaid: boolean,
): { render: 'image' | 'gradient'; note: string | null } {
  if (imageCached) return { render: 'image', note: null }
  return {
    render: 'gradient',
    note: alreadySaid ? null : 'The scene image is not available offline.',
  }
}

/** Rule 6: the cache never grows past the budget. */
export function withinBudget(sizeMb: number): boolean {
  return sizeMb >= 0 && sizeMb <= CACHE_BUDGET_MB
}

/** Rule 5 and rule 7: an offline scene edit queues, and nothing else about the plan is written. */
export function offlineWrite(kind: 'scene-edit' | 'plan-edit'): 'queued' | 'not-written' {
  return kind === 'scene-edit' ? 'queued' : 'not-written'
}
