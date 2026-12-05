/**
 * Energy fit by time of day (spec 08.05, AMB-501).
 *
 * The plan should put demanding work where the learner's attention is highest. This module owns the
 * default curve, the fit built from the learner's own focus ratings, and the ordering of flexible
 * items inside a day. It is a scheduling heuristic and nothing more: `ENERGY_FIT_DISCLAIMER_KEY`
 * names the one sentence the UI must show next to the curve, and no function here claims a health,
 * sleep or clinical basis (rule 7).
 *
 * Two invariants the tests hold:
 * - Until the learner has MIN_RATED_SESSIONS_FOR_FIT rated sessions, the curve is the default and
 *   says so (`isDefault: true`). A fit never starts on fewer ratings (rule 3).
 * - An ordering pass never moves a fixed item. Events and meals keep their minutes; only flexible
 *   items are placed around them (rule 4).
 */

/** One point of the curve: the hour it starts and how much attention it holds, 0 to 1. */
export interface EnergyPoint {
  hour: number
  value: number
}

/**
 * A curve plus what stands behind it. `sessions` is the number of rated sessions the fit used, so a
 * stored curve can say "fit from 14 sessions" instead of implying a measurement (rule 6).
 */
export interface EnergyCurve {
  points: EnergyPoint[]
  sessions: number
  /** True when these points are the default, not a fit. The UI labels it as a default (rule 1). */
  isDefault: boolean
}

/** The learner's rating of one session: 1 (scattered) to 5 (sharp), with the hour it started. */
export interface FocusRating {
  hour: number
  rating: 1 | 2 | 3 | 4 | 5
}

/** One hour the fit moved, with the ratings behind it, so the UI can say what changed and why. */
export interface EnergyAdjustment {
  hour: number
  from: number
  to: number
  delta: number
  ratings: number
}

export interface EnergyFit {
  curve: EnergyCurve
  /** Only the hours that had at least one rating, strongest change first. */
  adjustments: EnergyAdjustment[]
}

/** Rated sessions needed before a fit replaces the default (rule 3). */
export const MIN_RATED_SESSIONS_FOR_FIT = 10

/** Largest change one hour may take from a fit, so a handful of odd days cannot flatten the day. */
export const MAX_FIT_DELTA = 0.15

/** Catalog key for the one sentence that must sit beside the curve (rule 7). */
export const ENERGY_FIT_DISCLAIMER_KEY = 'planner.energy.disclaimer'

/**
 * The default: a morning peak around 10, an early afternoon dip around 14, a smaller evening rise.
 * Stated as a default of ours, never as a fact about the person reading it (rule 1).
 */
const DEFAULT_VALUES = [
  0.1, 0.06, 0.05, 0.05, 0.08, 0.15, 0.28, 0.45, 0.65, 0.85, 0.95, 0.9, 0.72, 0.55, 0.4, 0.45, 0.6,
  0.7, 0.62, 0.55, 0.45, 0.34, 0.24, 0.16,
] as const

export function defaultEnergyCurve(): EnergyCurve {
  return {
    points: DEFAULT_VALUES.map((value, hour) => ({ hour, value })),
    sessions: 0,
    isDefault: true,
  }
}

/** The curve a learner gets after clearing their learning data: the default, with no fit behind it. */
export function resetEnergyFit(): EnergyCurve {
  return defaultEnergyCurve()
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * Attention at a minute of the day, interpolated between the two hours it falls between, so a block
 * starting at 09:30 sits between the 09:00 and 10:00 points rather than snapping to one.
 */
export function energyAt(curve: EnergyCurve, minuteOfDay: number): number {
  const minute = clamp(minuteOfDay, 0, 24 * 60)
  const hour = Math.min(23, Math.floor(minute / 60))
  const next = (hour + 1) % 24
  const fraction = (minute - hour * 60) / 60
  const from = curve.points[hour]?.value ?? 0
  const to = curve.points[next]?.value ?? from
  return from + (to - from) * fraction
}

/** Ratings are 1 to 5; -1 is a scattered session and +1 a sharp one, so the midpoint is neutral. */
function normalized(rating: number): number {
  return (clamp(rating, 1, 5) - 3) / 2
}

/**
 * Fit the default curve to the learner's own ratings (rules 2 and 3). Fewer than
 * MIN_RATED_SESSIONS_FOR_FIT ratings returns the default unchanged with `isDefault: true`; there is
 * no partial fit, because a curve drawn from three afternoons would move real work on a guess.
 *
 * The fit is deliberately small: each hour moves by at most MAX_FIT_DELTA, and the per-hour change is
 * smoothed with its neighbours so one odd rating cannot carve a spike into the day.
 */
export function fitEnergyCurve(ratings: readonly FocusRating[]): EnergyFit {
  const usable = ratings.filter((r) => Number.isFinite(r.hour) && r.hour >= 0 && r.hour <= 23)
  if (usable.length < MIN_RATED_SESSIONS_FOR_FIT) {
    return { curve: defaultEnergyCurve(), adjustments: [] }
  }

  const perHour = new Map<number, number[]>()
  for (const r of usable) {
    const hour = Math.floor(r.hour)
    const list = perHour.get(hour) ?? []
    list.push(normalized(r.rating))
    perHour.set(hour, list)
  }

  const meanOf = (list: number[]) => list.reduce((sum, v) => sum + v, 0) / list.length
  const rawDelta = new Array<number>(24).fill(0)
  for (const [hour, list] of perHour) rawDelta[hour] = meanOf(list)

  // Smooth: the hour's own signal plus both neighbours, so the curve stays a curve.
  const smoothed = rawDelta.map((value, hour) => {
    const prev = rawDelta[(hour + 23) % 24]
    const next = rawDelta[(hour + 1) % 24]
    return (value + prev + next) / 3
  })

  const base = defaultEnergyCurve().points
  const points = base.map((point, hour) => ({
    hour,
    value: clamp(point.value + clamp(smoothed[hour], -1, 1) * MAX_FIT_DELTA, 0.02, 1),
  }))

  const adjustments: EnergyAdjustment[] = [...perHour.keys()]
    .map((hour) => ({
      hour,
      from: base[hour].value,
      to: points[hour].value,
      delta: points[hour].value - base[hour].value,
      ratings: perHour.get(hour)!.length,
    }))
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || a.hour - b.hour)

  return { curve: { points, sessions: usable.length, isDefault: false }, adjustments }
}

/** How much attention a kind of work asks for. Heavy work goes in the high hours first. */
export type TaskDemand = 'heavy' | 'light'

/** The task kinds the planner knows, mapped to the demand the spec states (rule 2). */
export const TASK_DEMAND: Record<string, TaskDemand> = {
  'new-material': 'heavy',
  'problem-solving': 'heavy',
  practice: 'heavy',
  writing: 'heavy',
  review: 'light',
  reading: 'light',
  admin: 'light',
}

/**
 * Demand for one item: the user's own override when there is one, otherwise the kind's demand. An
 * unknown kind is light rather than heavy, so an unclassified task cannot push real work out of a peak.
 */
export function demandOf(kind: string, override?: TaskDemand | null): TaskDemand {
  if (override === 'heavy' || override === 'light') return override
  return TASK_DEMAND[kind] ?? 'light'
}

/** One item a day may hold. A fixed item has its minutes already and is never moved. */
export interface PlanItemInput {
  id: string
  minutes: number
  demand: TaskDemand
  /** Set for events and meals: the item keeps these minutes (rule 4). */
  fixed?: { startMinute: number; endMinute: number } | null
  /** Lower is more due. Used to break ties and as the whole order when fit is off (rule 5). */
  dueRank?: number
}

export interface EnergyPlacement {
  id: string
  startMinute: number
  endMinute: number
}

export interface EnergyOrder {
  /** Item ids in the order the day reads: by start minute, then id. */
  order: string[]
  placements: EnergyPlacement[]
  /** Flexible items that did not fit in the free minutes, in the order they were tried. */
  unplaced: string[]
  /** Items whose start a fit moved away from where a due-order day would have put them. */
  moved: { id: string; fromStartMinute: number; toStartMinute: number }[]
}

export interface EnergyOrderOptions {
  /** When false the day keeps due order and nothing is moved (rule 5). */
  enabled?: boolean
  dayStartMinute?: number
  dayEndMinute?: number
}

function freeIntervals(
  fixed: readonly { startMinute: number; endMinute: number }[],
  dayStart: number,
  dayEnd: number,
): { startMinute: number; endMinute: number }[] {
  const sorted = [...fixed]
    .filter((f) => f.endMinute > dayStart && f.startMinute < dayEnd)
    .sort((a, b) => a.startMinute - b.startMinute || a.endMinute - b.endMinute)
  const gaps: { startMinute: number; endMinute: number }[] = []
  let cursor = dayStart
  for (const f of sorted) {
    const start = Math.max(dayStart, f.startMinute)
    if (start > cursor) gaps.push({ startMinute: cursor, endMinute: start })
    cursor = Math.max(cursor, Math.min(dayEnd, f.endMinute))
  }
  if (cursor < dayEnd) gaps.push({ startMinute: cursor, endMinute: dayEnd })
  return gaps
}

/**
 * Order one day (rules 2, 4 and 5). Fixed items are placed at their own minutes and are never moved.
 * Flexible items are tried heaviest first, then most due, then by id, and each one takes the free
 * stretch where the curve is highest at its start; ties go to the earlier start so the same inputs
 * always produce the same day. An item that fits nowhere comes back in `unplaced` instead of being
 * squeezed over a fixed item.
 *
 * `enabled: false` returns due order with the fixed items placed and flexible items left for the
 * page to lay out as it already does; that is the shape a learner gets when they turn fit off.
 */
export function orderByEnergy(
  items: readonly PlanItemInput[],
  curve: EnergyCurve,
  options: EnergyOrderOptions = {},
): EnergyOrder {
  const enabled = options.enabled ?? true
  const dayStart = options.dayStartMinute ?? 0
  const dayEnd = options.dayEndMinute ?? 24 * 60

  const fixedItems = items
    .filter((i) => i.fixed)
    .map((i) => ({ id: i.id, fixed: i.fixed!, dueRank: i.dueRank ?? 0 }))
    .sort((a, b) => a.fixed.startMinute - b.fixed.startMinute || a.id.localeCompare(b.id))
  const flexible = items
    .filter((i) => !i.fixed)
    .map((i) => ({ ...i, minutes: Math.max(1, Math.round(i.minutes)), dueRank: i.dueRank ?? 0 }))

  const fixedPlacements: EnergyPlacement[] = fixedItems.map((i) => ({
    id: i.id,
    startMinute: i.fixed.startMinute,
    endMinute: i.fixed.endMinute,
  }))

  if (!enabled) {
    const dueSorted = [...flexible]
      .sort((a, b) => a.dueRank - b.dueRank || a.id.localeCompare(b.id))
      .map((i) => i.id)
    return {
      order: [...fixedPlacements.map((p) => p.id), ...dueSorted],
      placements: fixedPlacements,
      unplaced: [],
      moved: [],
    }
  }

  const gaps = freeIntervals(
    fixedItems.map((i) => i.fixed),
    dayStart,
    dayEnd,
  )
  // Working copy of the gaps: a placed item takes minutes out of the middle of one.
  const open = gaps.map((g) => ({ ...g }))

  const queue = [...flexible].sort(
    (a, b) =>
      (a.demand === b.demand ? 0 : a.demand === 'heavy' ? -1 : 1) ||
      a.dueRank - b.dueRank ||
      a.id.localeCompare(b.id),
  )

  const placements: EnergyPlacement[] = [...fixedPlacements]
  const unplaced: string[] = []

  for (const item of queue) {
    let best: { gapIndex: number; startMinute: number; score: number } | null = null
    open.forEach((gap, gapIndex) => {
      if (gap.endMinute - gap.startMinute < item.minutes) return
      // Walk the starts a block could take inside this gap and keep the highest attention.
      for (let start = gap.startMinute; start + item.minutes <= gap.endMinute; start += 5) {
        const score = energyAt(curve, start)
        if (
          !best ||
          score > best.score + 1e-9 ||
          (Math.abs(score - best.score) <= 1e-9 && start < best.startMinute)
        ) {
          best = { gapIndex, startMinute: start, score }
        }
      }
    })
    if (!best) {
      unplaced.push(item.id)
      continue
    }
    const chosen = best as { gapIndex: number; startMinute: number; score: number }
    const gap = open[chosen.gapIndex]
    placements.push({
      id: item.id,
      startMinute: chosen.startMinute,
      endMinute: chosen.startMinute + item.minutes,
    })
    // The rest of the gap stays usable, split around the placed block.
    const before = { startMinute: gap.startMinute, endMinute: chosen.startMinute }
    const after = { startMinute: chosen.startMinute + item.minutes, endMinute: gap.endMinute }
    open.splice(chosen.gapIndex, 1, ...[before, after].filter((g) => g.endMinute > g.startMinute))
  }

  const order = [...placements]
    .sort((a, b) => a.startMinute - b.startMinute || a.id.localeCompare(b.id))
    .map((p) => p.id)

  // "What changed": compare each flexible item's start with a due-order day, so the UI can name it.
  const dueOnly = orderByEnergy(items, curve, { ...options, enabled: false })
  const dueStart = new Map(dueOnly.placements.map((p) => [p.id, p.startMinute]))
  const moved = placements
    .filter((p) => dueStart.has(p.id) && dueStart.get(p.id) !== p.startMinute)
    .map((p) => ({ id: p.id, fromStartMinute: dueStart.get(p.id)!, toStartMinute: p.startMinute }))

  return { order, placements, unplaced, moved }
}
