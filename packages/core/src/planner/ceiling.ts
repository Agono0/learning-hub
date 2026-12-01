/**
 * PLN-185 — the daily ceiling as a hard limit. Pure: the caller passes the days it built and the
 * ceiling the learner set, and gets a verdict per day. Nothing here deletes work, and nothing here
 * changes the ceiling: lowering it flags the days over the new figure and asks for a rebalance, and
 * raising it adds nothing.
 *
 * The storage and the two routes wait for a migration id, so this module is the rule on its own.
 */
import { PREP_DEFAULTS } from '../exam-prep/model'

/** The model cap on planned items in one day. A ceiling can never be set above it (rule 2). */
export const MAX_ITEMS_PER_DAY = PREP_DEFAULTS.maxPerDay

export interface PlannerCeiling {
  /** Most items in a day. null means no item ceiling. */
  maxItems: number | null
  /** Most minutes in a day. null means no minute ceiling. */
  maxMinutes: number | null
}

/** What one day of a plan asks for. */
export interface CeilingDay {
  date: string
  items: number
  minutes: number
}

export type CeilingVerdict = 'within' | 'at-ceiling' | 'over'

export interface DayCeilingCheck {
  date: string
  verdict: CeilingVerdict
  /** Items over the ceiling, 0 when within. */
  overItems: number
  /** Minutes over the ceiling, 0 when within. */
  overMinutes: number
  /** True when the day sits exactly on the ceiling, so nothing else fits (rule 5). */
  full: boolean
}

export type CeilingResult = { ok: true; ceiling: PlannerCeiling } | { ok: false; error: string }

const wholeOrNull = (n: number | null | undefined): number | null =>
  n === null || n === undefined || !Number.isFinite(n) ? null : Math.floor(n)

/**
 * Read a ceiling the learner typed. Items above the model cap are refused rather than quietly
 * lowered, because a ceiling the app silently changes is not the ceiling they set (rules 2 and 8).
 */
export function normalizeCeiling(input: Partial<PlannerCeiling>): CeilingResult {
  const items = wholeOrNull(input.maxItems)
  const minutes = wholeOrNull(input.maxMinutes)
  if (items !== null && items < 1)
    return { ok: false, error: 'The daily item ceiling must be at least 1.' }
  if (items !== null && items > MAX_ITEMS_PER_DAY)
    return {
      ok: false,
      error: `The daily item ceiling cannot be more than ${MAX_ITEMS_PER_DAY} items.`,
    }
  if (minutes !== null && minutes < 1)
    return { ok: false, error: 'The daily minute ceiling must be at least 1 minute.' }
  return { ok: true, ceiling: { maxItems: items, maxMinutes: minutes } }
}

/** One day against the ceiling. Both figures are enforced, and the stricter one decides. */
export function checkDay(day: CeilingDay, ceiling: PlannerCeiling): DayCeilingCheck {
  const overItems = ceiling.maxItems === null ? 0 : Math.max(0, day.items - ceiling.maxItems)
  const overMinutes =
    ceiling.maxMinutes === null ? 0 : Math.max(0, day.minutes - ceiling.maxMinutes)
  const atItems = ceiling.maxItems !== null && day.items === ceiling.maxItems
  const atMinutes = ceiling.maxMinutes !== null && day.minutes === ceiling.maxMinutes
  const verdict: CeilingVerdict =
    overItems > 0 || overMinutes > 0 ? 'over' : atItems || atMinutes ? 'at-ceiling' : 'within'
  return {
    date: day.date,
    verdict,
    overItems,
    overMinutes,
    full: verdict === 'at-ceiling',
  }
}

/** Every day's verdict, in order. A plan over the ceiling is reported, never trimmed (rule 3). */
export function checkPlan(days: readonly CeilingDay[], ceiling: PlannerCeiling): DayCeilingCheck[] {
  return days.map((d) => checkDay(d, ceiling))
}

/** Days that cannot hold another item or minute, so the planner can say why nothing else fits. */
export function fullDays(days: readonly CeilingDay[], ceiling: PlannerCeiling): string[] {
  return checkPlan(days, ceiling)
    .filter((d) => d.full)
    .map((d) => d.date)
}

export interface CeilingChange {
  /** Days over the ceiling now in force. Work on them is kept (rule 6). */
  overCeilingDays: DayCeilingCheck[]
  /** True when the app should offer a rebalance rather than rebalance on its own. */
  rebalanceOffered: boolean
  /** True when the ceiling went up. Raising it adds no work by itself (rule 7). */
  raised: boolean
  /** A sentence the planner settings screen can show as it stands. */
  message: string
}

/**
 * What changing the ceiling does to plans already built. Nothing is deleted and nothing is added;
 * the days over the new figure are named and a rebalance is offered.
 */
export function ceilingChange(
  days: readonly CeilingDay[],
  previous: PlannerCeiling,
  next: PlannerCeiling,
): CeilingChange {
  const checks = checkPlan(days, next).filter((d) => d.verdict === 'over')
  const raised =
    (next.maxItems ?? Infinity) > (previous.maxItems ?? Infinity) ||
    (next.maxMinutes ?? Infinity) > (previous.maxMinutes ?? Infinity)
  return {
    overCeilingDays: checks,
    rebalanceOffered: checks.length > 0,
    raised,
    message: checks.length
      ? `${checks.length} ${checks.length === 1 ? 'day is' : 'days are'} over the new ceiling. Nothing was removed; a rebalance would move the work.`
      : raised
        ? 'The ceiling went up. Nothing was added; run a rebalance if you want the extra room used.'
        : 'Every planned day fits the new ceiling.',
  }
}
