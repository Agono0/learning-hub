/**
 * PLN-182 — a rebalance the learner can inspect before accepting.
 *
 * A new distribution of the same remaining work over the days left, shown as a diff. Nothing changes until
 * the learner accepts: {@link previewRebalance} returns the preview and never the new plan as applied state,
 * and {@link applyRebalance} is the only function that produces it. Refusing is doing nothing, so the plan
 * stays exactly as it was.
 *
 * Held rules: every day stays within the learner's ceiling and the model cap (PLN-185); work never moves past a
 * hard deadline; dropped items are never re-added (PLN-184 rule 4, carried here by the `dropped` flag); a day may end up empty because rest days
 * are part of a plan; when the work cannot fit, the preview states the shortfall in items and offers catch-up
 * or a soft deadline move instead of pretending; an accepted rebalance is one history entry.
 */
import { PREP_DEFAULTS } from '../exam-prep/model'
import { appendHistory, type PlanHistory } from './history'
import { planDayAdd, planDayDiff } from './plan-days'

export interface RebalanceItem {
  id: string
  /** Planned day; a day before `today` means overdue. */
  day: string
  /** Finished items are not part of the remaining work. */
  done: boolean
  /** Dropped items are never planned again. */
  dropped: boolean
}

export interface RebalanceInput {
  items: readonly RebalanceItem[]
  today: string
  /** Last day work may sit on, inclusive: the hard deadline, or the last day of the horizon. */
  lastDay: string
  /** Days with no work by the learner's choice (rest days). */
  restDays?: readonly string[]
  /** The learner's own daily ceiling in items (PLN-185). Read from their setting; this module never changes it. */
  ceilingItems: number
}

export interface DayDiff {
  date: string
  before: number
  after: number
}

export interface ItemMove {
  id: string
  from: string
  to: string
}

export interface RebalancePreview {
  /** Days from today to `lastDay` that can hold work, in order. */
  days: string[]
  diff: DayDiff[]
  moves: ItemMove[]
  /** Items that cannot be placed under the limits. Zero when the work fits. */
  shortfallItems: number
  /** The items counted in the shortfall, so the screen can name them. */
  unplacedIds: string[]
  /** The per day limit that applied, and what set it. */
  dayLimit: number
  limitSetBy: 'ceiling' | 'model-cap' | 'even-spread'
  /** What to offer when the work cannot fit. Empty when it fits. */
  offers: ('catch-up' | 'soft-deadline-move')[]
  /** True when nothing would move; the plan is already balanced. */
  unchanged: boolean
}

/** The input shape the preview is computed from, kept so apply can refuse a stale preview (rule 7). */
export function planFingerprint(items: readonly RebalanceItem[]): string {
  return items
    .filter((i) => !i.done && !i.dropped)
    .map((i) => `${i.id}@${i.day}`)
    .sort()
    .join('|')
}

/** Compute the preview. Pure. The plan is not changed. */
export function previewRebalance(input: RebalanceInput): RebalancePreview {
  const rest = new Set(input.restDays ?? [])
  const days: string[] = []
  const span = planDayDiff(input.today, input.lastDay)
  for (let i = 0; i <= span; i++) {
    const d = planDayAdd(input.today, i)
    if (!rest.has(d)) days.push(d)
  }
  const work = input.items
    .filter((i) => !i.done && !i.dropped)
    .sort((a, b) =>
      a.day < b.day ? -1 : a.day > b.day ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
    )

  const hardCap = Math.min(input.ceilingItems, PREP_DEFAULTS.maxPerDay)
  const cap = Math.max(0, hardCap)
  const spread = days.length === 0 ? 0 : Math.ceil(work.length / days.length)
  const dayLimit = Math.min(cap, Math.max(spread, 0))
  const limitSetBy: RebalancePreview['limitSetBy'] =
    spread > cap
      ? input.ceilingItems <= PREP_DEFAULTS.maxPerDay
        ? 'ceiling'
        : 'model-cap'
      : 'even-spread'

  const before = new Map<string, number>()
  for (const w of work) before.set(w.day, (before.get(w.day) ?? 0) + 1)

  const after = new Map<string, string[]>()
  for (const d of days) after.set(d, [])
  const pool: RebalanceItem[] = []
  // Pass 1: keep every item on its own day while that day is within the limit. Overdue, rest-day and
  // post-deadline items go to the pool.
  for (const w of work) {
    const slot = after.get(w.day)
    if (slot && slot.length < dayLimit) slot.push(w.id)
    else pool.push(w)
  }
  // Pass 2: fill the earliest days that still have room, in order.
  const unplaced: string[] = []
  for (const w of pool) {
    const target = days.find((d) => after.get(d)!.length < dayLimit)
    if (target === undefined) unplaced.push(w.id)
    else after.get(target)!.push(w.id)
  }

  const where = new Map<string, string>()
  for (const [d, ids] of after) for (const id of ids) where.set(id, d)
  const moves: ItemMove[] = []
  for (const w of work) {
    const to = where.get(w.id)
    if (to !== undefined && to !== w.day) moves.push({ id: w.id, from: w.day, to })
  }
  const diffDays = new Set<string>([...days, ...before.keys()])
  const diff: DayDiff[] = [...diffDays]
    .sort()
    .map((date) => ({ date, before: before.get(date) ?? 0, after: after.get(date)?.length ?? 0 }))
    .filter((d) => d.before !== d.after || days.includes(d.date))

  const short = unplaced.length
  return {
    days,
    diff,
    moves,
    shortfallItems: short,
    unplacedIds: unplaced,
    dayLimit,
    limitSetBy,
    offers: short > 0 ? ['catch-up', 'soft-deadline-move'] : [],
    unchanged: moves.length === 0 && short === 0,
  }
}

export interface RebalanceApplied {
  items: RebalanceItem[]
  history: PlanHistory
}

/**
 * Accept a preview. Throws if the plan changed since the preview was made (the diff would reference blocks the
 * learner no longer sees), so the caller recomputes and asks again. Moves every moved item; leaves unplaced items
 * where they are, because refusing to place them is not the same as deleting them.
 */
export function applyRebalance(
  input: RebalanceInput,
  preview: RebalancePreview,
  previewedFingerprint: string,
  history: PlanHistory,
): RebalanceApplied {
  if (planFingerprint(input.items) !== previewedFingerprint) {
    throw new Error('The plan changed after the preview was made. Preview again before accepting.')
  }
  const to = new Map(preview.moves.map((m) => [m.id, m.to]))
  const items = input.items.map((i) => (to.has(i.id) ? { ...i, day: to.get(i.id)! } : { ...i }))
  const daysTouched = new Set<string>()
  for (const m of preview.moves) {
    daysTouched.add(m.from)
    daysTouched.add(m.to)
  }
  const next =
    preview.moves.length === 0
      ? history
      : appendHistory(history, {
          day: input.today,
          kind: 'rebalance-accepted',
          counts: { items: preview.moves.length, days: daysTouched.size },
        })
  return { items, history: next }
}

/** Refusing leaves the plan exactly as it was: the same items, the same history. */
export function refuseRebalance(input: RebalanceInput, history: PlanHistory): RebalanceApplied {
  return { items: input.items.map((i) => ({ ...i })), history }
}
