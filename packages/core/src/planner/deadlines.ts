/**
 * PLN-180 — deadlines, hard and soft, and what the planner may do with each.
 *
 * A hard deadline (an exam sitting, a submission cut-off, a date the learner fixed) is never proposed for
 * moving. A soft deadline is a target and can be moved only through a preview the learner confirms. A
 * deadline in the past is missed and is not rolled forward. A deadline with no time ends at the end of the
 * day in the learner's zone, and the surface says so. The planner never invents a deadline.
 */
import { dayKeyInZone, instantAtWallClock } from '../planning-zones/index'
import { isPlanDay, planDayAdd, planDayDiff } from './plan-days'

export type DeadlineKind = 'hard' | 'soft'

export interface PlanDeadline {
  id: string
  /** The learner's own label. */
  label: string
  /** `YYYY-MM-DD` in the planning zone. */
  day: string
  /** `HH:MM` local; null = end of day (rule 7). */
  time: string | null
  kind: DeadlineKind
}

export type DeadlineStanding = 'upcoming' | 'today' | 'missed'

/** New deadlines default to soft (rule 1). */
export function newDeadline(input: {
  id: string
  label: string
  day: string
  time?: string | null
  kind?: DeadlineKind
}): PlanDeadline {
  if (!isPlanDay(input.day)) throw new RangeError('deadline day must be a real YYYY-MM-DD')
  const time = input.time ?? null
  if (time !== null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
    throw new RangeError('time must be HH:MM')
  const label = input.label.trim()
  if (label.length === 0 || label.length > 120)
    throw new RangeError('label must be 1 to 120 characters')
  return { id: input.id, label, day: input.day, time, kind: input.kind ?? 'soft' }
}

/** The instant a deadline falls due in `zone`: its time, or the end of its day (24:00 = start of the next day). */
export function deadlineInstant(d: PlanDeadline, zone: string): Date {
  if (d.time === null) return instantAtWallClock(zone, planDayAdd(d.day, 1), 0, 0)
  const [hh, mm] = d.time.split(':').map(Number)
  return instantAtWallClock(zone, d.day, hh!, mm!)
}

/** Missed is a fact about the clock, not a state to roll forward (rule 5). */
export function deadlineStanding(
  d: PlanDeadline,
  now: Date | string | number,
  zone: string,
): DeadlineStanding {
  if (new Date(now).getTime() >= deadlineInstant(d, zone).getTime()) return 'missed'
  return dayKeyInZone(now, zone) === d.day ? 'today' : 'upcoming'
}

/** The sentence a surface shows next to the date so a soft target is never read as a fixed one (rule 6, 7). */
export function deadlineLabel(d: PlanDeadline): string {
  const when = d.time === null ? `${d.day}, end of day` : `${d.day} ${d.time}`
  return `${d.kind === 'hard' ? 'Fixed deadline' : 'Target'}: ${d.label}, ${when}`
}

export type MoveProposal =
  | { allowed: false; reason: 'hard-deadline' | 'missed' }
  | {
      allowed: true
      requiresConfirmedPreview: true
      fromDay: string
      toDay: string
      daysShift: number
    }

/**
 * May the planner PROPOSE moving this deadline? Never for a hard one (rule 2); never for a missed one
 * (rule 5); for a soft one only as a preview that needs the learner's confirmation (rule 3).
 */
export function proposeDeadlineMove(
  d: PlanDeadline,
  toDay: string,
  now: Date | string | number,
  zone: string,
): MoveProposal {
  if (d.kind === 'hard') return { allowed: false, reason: 'hard-deadline' }
  if (deadlineStanding(d, now, zone) === 'missed') return { allowed: false, reason: 'missed' }
  if (!isPlanDay(toDay)) throw new RangeError('target day must be a real YYYY-MM-DD')
  return {
    allowed: true,
    requiresConfirmedPreview: true,
    fromDay: d.day,
    toDay,
    daysShift: planDayDiff(d.day, toDay),
  }
}

export interface HardMovePreview {
  deadlineId: string
  fromDay: string
  toDay: string
  /** Plan blocks and items that sit on days that would fall after or before the new date: counted, not edited. */
  affectedItems: number
  /** The sentence the confirm shows (rule 4). */
  message: string
}

/**
 * Moving a hard deadline is its own action with its own confirm. This builds that confirm's content; it
 * does not move anything. `itemsAfterNewDate` and `itemsBeforeNewDate` come from the current plan.
 */
export function hardMovePreview(
  d: PlanDeadline,
  toDay: string,
  itemsOnDays: readonly { day: string; items: number }[],
): HardMovePreview {
  if (d.kind !== 'hard') throw new RangeError('use proposeDeadlineMove for a soft deadline')
  if (!isPlanDay(toDay)) throw new RangeError('target day must be a real YYYY-MM-DD')
  const lo = toDay < d.day ? toDay : d.day
  const hi = toDay < d.day ? d.day : toDay
  const affected = itemsOnDays
    .filter((x) => x.day > lo && x.day <= hi)
    .reduce((n, x) => n + x.items, 0)
  const dir = toDay < d.day ? 'earlier' : 'later'
  return {
    deadlineId: d.id,
    fromDay: d.day,
    toDay,
    affectedItems: affected,
    message: `Moving the fixed deadline "${d.label}" from ${d.day} to ${toDay} (${dir}) changes where ${affected} planned items fall. Nothing moves until you confirm.`,
  }
}

/** A deadline is invented only when the learner set it: course dates alone never create one (rule 8). */
export function deadlinesFromLearner(
  sources: readonly { origin: 'learner' | 'course'; deadline: PlanDeadline }[],
): PlanDeadline[] {
  return sources.filter((s) => s.origin === 'learner').map((s) => s.deadline)
}

/** The deadline that binds the plan: the nearest not-yet-missed one, hard ones first on a tie. */
export function bindingDeadline(
  ds: readonly PlanDeadline[],
  now: Date | string | number,
  zone: string,
): PlanDeadline | null {
  const live = ds.filter((d) => deadlineStanding(d, now, zone) !== 'missed')
  if (live.length === 0) return null
  return [...live].sort(
    (a, b) =>
      deadlineInstant(a, zone).getTime() - deadlineInstant(b, zone).getTime() ||
      (a.kind === b.kind ? 0 : a.kind === 'hard' ? -1 : 1),
  )[0]!
}
