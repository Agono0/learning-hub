/**
 * Energy fit for the daily plan (spec 08 AMB-501). Pure rules: the default
 * curve, the weight of a task, the fitted adjustment once the user has rated
 * enough sessions, and the one thing the curve is allowed to touch - the order
 * of flexible items.
 *
 * The default is a default and says so (rule 1): a morning peak and an early
 * afternoon dip, not a fact about this user. Nothing here makes a medical or
 * clinical claim (rule 7); it is a scheduling heuristic from the user's own
 * ratings.
 */

/** One point of the curve: local minutes from midnight, level from 0 to 1. */
export interface EnergyPoint {
  minute: number
  level: number
}

/**
 * Rule 1: the default curve, labelled as a default wherever it is shown.
 * Morning peak, early afternoon dip, a smaller late-afternoon rise, and an
 * evening that fades.
 */
export const DEFAULT_ENERGY_CURVE: readonly EnergyPoint[] = [
  { minute: 6 * 60, level: 0.35 },
  { minute: 9 * 60, level: 0.9 },
  { minute: 13 * 60, level: 0.5 },
  { minute: 17 * 60, level: 0.8 },
  { minute: 21 * 60, level: 0.55 },
  { minute: 23 * 60, level: 0.3 },
]

/** Rule 3: the fit starts only after ten rated sessions. */
export const MIN_FIT_SESSIONS = 10

/** The kinds the plan can weigh (rule 2). */
export const TASK_KINDS = ['new-material', 'problem-solving', 'review', 'reading'] as const
export type TaskKind = (typeof TASK_KINDS)[number]

export type TaskWeight = 'heavy' | 'light'

/**
 * Rule 2: new material and problem solving are heavy, review and reading are
 * light. A kind the plan does not know is treated as heavy, because putting
 * unknown work in a dip is the safer mistake.
 */
export function taskWeightFor(kind: string): TaskWeight {
  return kind === 'review' || kind === 'reading' ? 'light' : 'heavy'
}

/** Clamps a level into the 0 to 1 the curve is stated in. */
function clampLevel(level: number): number {
  if (!Number.isFinite(level)) return 0
  return Math.max(0, Math.min(1, level))
}

/**
 * The curve's level at a minute, interpolated between the points around it. The
 * first point's level holds before it and the last point's level holds after it,
 * so an early start or a late night has an answer instead of a hole.
 */
export function energyAt(curve: readonly EnergyPoint[], minute: number): number {
  if (curve.length === 0) return 0
  const points = [...curve].sort((a, b) => a.minute - b.minute)
  const at = ((minute % 1440) + 1440) % 1440
  if (at <= points[0].minute) return clampLevel(points[0].level)
  const last = points[points.length - 1]
  if (at >= last.minute) return clampLevel(last.level)
  for (let i = 1; i < points.length; i += 1) {
    const right = points[i]
    if (at > right.minute) continue
    const left = points[i - 1]
    const span = right.minute - left.minute
    if (span <= 0) return clampLevel(right.level)
    const share = (at - left.minute) / span
    return clampLevel(left.level + (right.level - left.level) * share)
  }
  return clampLevel(last.level)
}

/** One rated session: the local minute it started and the rating the user gave. */
export interface EnergyRating {
  minute: number
  /** 1 to 5, the same scale the session record uses. */
  rating: number
}

export interface FittedCurve {
  fitted: true
  points: EnergyPoint[]
  sessionsCount: number
  /** Rule 3: what changed, in words the screen can show. */
  changes: string[]
}

export interface NotFitted {
  fitted: false
  sessionsCount: number
  /** How many more rated sessions the fit needs. */
  needed: number
}

/**
 * Rule 3: a simple adjustment from the user's own ratings. Each rated session
 * pulls the curve at its own minute toward the rating it got, halfway, so a
 * handful of good mornings do not flip an evening. Below ten rated sessions
 * nothing is fitted and the app says how many more it needs.
 */
export function fitEnergyCurve(
  ratings: readonly EnergyRating[],
  base: readonly EnergyPoint[] = DEFAULT_ENERGY_CURVE,
): FittedCurve | NotFitted {
  const usable = ratings.filter((r) => Number.isFinite(r.minute) && Number.isFinite(r.rating))
  const sessionsCount = usable.length
  if (sessionsCount < MIN_FIT_SESSIONS) {
    return { fitted: false, sessionsCount, needed: MIN_FIT_SESSIONS - sessionsCount }
  }
  const points = [...base]
    .sort((a, b) => a.minute - b.minute)
    .map((point) => {
      const near = usable.filter((r) => Math.abs(r.minute - point.minute) <= 120)
      if (near.length === 0) return { ...point, level: clampLevel(point.level) }
      const target = near.reduce((sum, r) => sum + clampLevel((r.rating - 1) / 4), 0) / near.length
      const pulled = point.level + (target - point.level) * 0.5
      return { ...point, level: clampLevel(pulled) }
    })
  const changes: string[] = []
  for (let i = 0; i < points.length; i += 1) {
    const before = clampLevel(base[i]?.level ?? 0)
    const after = points[i].level
    if (Math.abs(after - before) < 0.05) continue
    const hour = Math.floor(points[i].minute / 60)
    changes.push(after > before ? `${hour}:00 rose` : `${hour}:00 dipped`)
  }
  return { fitted: true, points, sessionsCount, changes }
}

/** Rule 5: with the fit off, the plan keeps due order and nothing is reordered. */
export interface FlexibleItem {
  id: string
  minute: number
  kind: string
  /** A fixed item is never moved by the curve (rule 4). */
  fixed?: boolean
  /** Rule 2: the user can override the weight per task. */
  weightOverride?: TaskWeight
}

/**
 * Rule 4: the curve orders flexible items and moves nothing else. Fixed items
 * keep their places and flexible ones are dealt back into the free slots, heavy
 * work where the curve is highest. With `enabled` false the list comes back
 * unchanged, in due order.
 */
export function orderFlexibleItems(
  items: readonly FlexibleItem[],
  curve: readonly EnergyPoint[] = DEFAULT_ENERGY_CURVE,
  enabled = true,
): FlexibleItem[] {
  const sorted = [...items].sort((a, b) => a.minute - b.minute)
  if (!enabled) return sorted
  const fixed = sorted.filter((item) => item.fixed)
  const flexible = sorted.filter((item) => !item.fixed)
  if (flexible.length === 0) return sorted
  const weight = (item: FlexibleItem) => item.weightOverride ?? taskWeightFor(item.kind)
  // The slots stay where they are; only which item sits in which slot changes.
  const slots = flexible.map((item) => item.minute)
  const byEnergy = [...slots].sort((a, b) => energyAt(curve, b) - energyAt(curve, a) || a - b)
  const heavy = [...flexible]
    .filter((item) => weight(item) === 'heavy')
    .sort((a, b) => a.id.localeCompare(b.id))
  const light = [...flexible]
    .filter((item) => weight(item) === 'light')
    .sort((a, b) => a.id.localeCompare(b.id))
  const minuteFor = new Map<string, number>()
  for (const [index, item] of [...heavy, ...light].entries()) {
    minuteFor.set(item.id, byEnergy[index])
  }
  const placed = flexible.map((item) => ({
    ...item,
    minute: minuteFor.get(item.id) ?? item.minute,
  }))
  return [...fixed, ...placed].sort((a, b) => a.minute - b.minute)
}

/** Rule 6: clearing learning data puts the default curve back and drops the fit. */
export function resetEnergyCurve(): { points: EnergyPoint[]; sessionsCount: number } {
  return { points: [...DEFAULT_ENERGY_CURVE], sessionsCount: 0 }
}
