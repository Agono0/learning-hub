/**
 * PLN-112 — auto-rescheduling of the learner's own study blocks, with undo.
 *
 * Two triggers (spec 19.2): the learner moves a block so it overlaps another, or finishes a task early.
 * Both are pure: the caller passes the day's blocks and gets back the new layout, a list of what moved
 * for the toast, and an undo record. Nothing here writes.
 *
 * Rules held in this file:
 *  1. Only the learner's own study blocks move. Meetings (busy intervals) and past days never do.
 *  2. On a conflict the other block moves to the next free time, split if it has to be. A block that
 *     cannot fit leaves the calendar and stays on the task list: it is returned as unscheduled, never
 *     deleted.
 *  3. On an early finish, back-to-back blocks after the freed time move forward and stop at the first
 *     gap of 30 minutes or more (our value, `EARLY_FINISH_STOP_GAP_MINUTES`).
 *  4. Undo reverts the other blocks only, found by where the move put them. The learner's own move stays.
 *  5. Each trigger has a setting; `skipOnce` is the modifier key.
 *  6. A pinned block never moves, and a pinned block as the learner's own move triggers nothing.
 */

export const EARLY_FINISH_STOP_GAP_MINUTES = 30
/** A piece shorter than this is not worth a block; the rest is unscheduled instead. */
export const MIN_PIECE_MINUTES = 5

export interface PlanBlockRow {
  /** Stable block id. Split pieces get `<id>#<n>`. */
  id: string
  taskId: number
  date: string
  startMinute: number
  endMinute: number
  /** The learner pinned this block to a time: it never moves (rule 6). */
  pinned: boolean
}

export interface DayWindow {
  date: string
  /** Study hours, minutes from local midnight. */
  startMinute: number
  endMinute: number
  /** Meetings and anything else the planner may not move. */
  busy: readonly { startMinute: number; endMinute: number }[]
  /** Nothing may be placed before this minute on today. */
  notBeforeMinute?: number
  /** True for a day before today: no block on it moves. */
  past?: boolean
}

export interface RescheduleSettings {
  /** Setting: move other blocks when the learner's move overlaps them (default true). */
  onConflict?: boolean
  /** Setting: pull following blocks forward after an early finish (default true). */
  onEarlyFinish?: boolean
  /** The modifier key: skip the automatic move this once. */
  skipOnce?: boolean
}

export interface MovedBlock {
  id: string
  taskId: number
  before: { startMinute: number; endMinute: number }
  /** The pieces it became. One piece for a plain move; more when split. */
  after: { id: string; startMinute: number; endMinute: number }[]
}

export interface UnscheduledBlock {
  id: string
  taskId: number
  /** Minutes that found no room. The task stays on the list with these minutes still to place. */
  minutes: number
}

export interface RescheduleUndo {
  /** The blocks as they were before the automatic move, other blocks only. */
  restore: PlanBlockRow[]
  /**
   * Where the move put blocks (the pieces it created and the places it moved blocks to), by geometry. Geometry,
   * not id: ids of stored blocks do not survive a write, and a moved block keeps no old position to match on.
   */
  remove: { date: string; startMinute: number; endMinute: number }[]
}

export interface RescheduleResult {
  trigger: 'conflict' | 'early-finish'
  /** The day's blocks after the move, sorted by start. */
  blocks: PlanBlockRow[]
  moved: MovedBlock[]
  unscheduled: UnscheduledBlock[]
  /** Why nothing happened, when nothing did. */
  skippedReason: string | null
  undo: RescheduleUndo | null
  /** One note per moved or unscheduled block, in start order. See `RescheduleNote`. */
  summary: RescheduleNote[]
}

/**
 * One line the caller can say about a block that moved or did not fit: the catalog key and the
 * numbers, never the words. A clock time written into an English sentence here cannot follow the
 * reader's language or numerals, and this module has no translator, so the sentence belongs to
 * whoever paints it. Nothing reads these today: the planner's toast composes its own count message
 * from `moved` and `unscheduled`. They stay because a caller that wants the detail should not have
 * to re-derive it, and because dropping the decision here would be a decision about someone else's
 * screen.
 */
export type RescheduleNote =
  | {
      key: 'planner.reschedule.moved'
      taskId: number
      /** Where the block was, in minutes from midnight. */
      from: { startMinute: number; endMinute: number }
      /** Where its pieces went, in minutes from midnight. */
      to: { startMinute: number; endMinute: number }[]
    }
  | { key: 'planner.reschedule.unscheduled'; taskId: number; minutes: number }

interface Interval {
  startMinute: number
  endMinute: number
}

const byStart = (a: Interval, b: Interval) =>
  a.startMinute - b.startMinute || a.endMinute - b.endMinute

function overlaps(a: Interval, b: Interval): boolean {
  return a.startMinute < b.endMinute && b.startMinute < a.endMinute
}

function validBlock(b: PlanBlockRow): boolean {
  return (
    Number.isFinite(b.startMinute) &&
    Number.isFinite(b.endMinute) &&
    b.endMinute > b.startMinute &&
    b.startMinute >= 0 &&
    b.endMinute <= 24 * 60
  )
}

/** Merge a list of occupied intervals so a free-gap scan is a single pass. */
function mergeIntervals(list: readonly Interval[]): Interval[] {
  const sorted = [...list].filter((i) => i.endMinute > i.startMinute).sort(byStart)
  const out: Interval[] = []
  for (const i of sorted) {
    const last = out[out.length - 1]
    if (last && i.startMinute <= last.endMinute) {
      last.endMinute = Math.max(last.endMinute, i.endMinute)
    } else out.push({ ...i })
  }
  return out
}

/** Free gaps inside `[from, to)` after removing the occupied intervals. */
export function freeGapsBetween(
  from: number,
  to: number,
  occupied: readonly Interval[],
): Interval[] {
  const gaps: Interval[] = []
  let cursor = from
  for (const o of mergeIntervals(occupied)) {
    if (o.endMinute <= cursor) continue
    if (o.startMinute >= to) break
    if (o.startMinute > cursor)
      gaps.push({ startMinute: cursor, endMinute: Math.min(o.startMinute, to) })
    cursor = Math.max(cursor, o.endMinute)
    if (cursor >= to) break
  }
  if (cursor < to) gaps.push({ startMinute: cursor, endMinute: to })
  return gaps.filter((g) => g.endMinute > g.startMinute)
}

/**
 * Place `minutes` at the earliest free time at or after `notBefore`, using one gap when one is big
 * enough and otherwise filling gaps in order. Returns the pieces and the minutes that found no room.
 */
function placeEarliest(
  minutes: number,
  notBefore: number,
  window: DayWindow,
  occupied: readonly Interval[],
): { pieces: Interval[]; leftover: number } {
  const floor = Math.max(window.startMinute, notBefore, window.notBeforeMinute ?? 0)
  const gaps = freeGapsBetween(floor, window.endMinute, occupied)
  const whole = gaps.find((g) => g.endMinute - g.startMinute >= minutes)
  if (whole) {
    return {
      pieces: [{ startMinute: whole.startMinute, endMinute: whole.startMinute + minutes }],
      leftover: 0,
    }
  }
  const pieces: Interval[] = []
  let left = minutes
  for (const g of gaps) {
    if (left <= 0) break
    const size = Math.min(left, g.endMinute - g.startMinute)
    if (size < MIN_PIECE_MINUTES && size < left) continue
    pieces.push({ startMinute: g.startMinute, endMinute: g.startMinute + size })
    left -= size
  }
  return { pieces, leftover: Math.max(0, left) }
}

function fixedOccupancy(
  window: DayWindow,
  blocks: readonly PlanBlockRow[],
  movingIds: ReadonlySet<string>,
): Interval[] {
  const occ: Interval[] = window.busy.map((b) => ({
    startMinute: b.startMinute,
    endMinute: b.endMinute,
  }))
  for (const b of blocks)
    if (!movingIds.has(b.id)) occ.push({ startMinute: b.startMinute, endMinute: b.endMinute })
  return occ
}

function noteOf(m: MovedBlock): RescheduleNote {
  return {
    key: 'planner.reschedule.moved',
    taskId: m.taskId,
    from: { startMinute: m.before.startMinute, endMinute: m.before.endMinute },
    to: m.after.map((p) => ({ startMinute: p.startMinute, endMinute: p.endMinute })),
  }
}

function nothing(
  trigger: RescheduleResult['trigger'],
  blocks: readonly PlanBlockRow[],
  reason: string,
): RescheduleResult {
  return {
    trigger,
    blocks: [...blocks].sort(byStart),
    moved: [],
    unscheduled: [],
    skippedReason: reason,
    undo: null,
    summary: [],
  }
}

/**
 * The learner moved or resized block `changedId`. Every other own, unpinned block it now overlaps shifts to
 * the next free time. The learner's block is the one fixed point of the move.
 */
export function rescheduleOnConflict(
  blocks: readonly PlanBlockRow[],
  changedId: string,
  window: DayWindow,
  settings: RescheduleSettings = {},
): RescheduleResult {
  const day = blocks.filter((b) => b.date === window.date && validBlock(b))
  const changed = day.find((b) => b.id === changedId)
  if (!changed) return nothing('conflict', day, 'The moved block is not on this day.')
  if (window.past) return nothing('conflict', day, 'Past days never move.')
  if (settings.onConflict === false)
    return nothing('conflict', day, 'Rescheduling on conflict is turned off.')
  if (settings.skipOnce) return nothing('conflict', day, 'Skipped once.')
  if (changed.pinned)
    return nothing('conflict', day, 'A pinned block does not trigger a reschedule.')

  const hit = day
    .filter((b) => b.id !== changed.id && !b.pinned && overlaps(b, changed))
    .sort(byStart)
  if (hit.length === 0) return nothing('conflict', day, 'No other study block overlaps.')

  const moving = new Set(hit.map((b) => b.id))
  const occupied = fixedOccupancy(window, day, moving)
  const moved: MovedBlock[] = []
  const unscheduled: UnscheduledBlock[] = []
  const placed: PlanBlockRow[] = []

  for (const b of hit) {
    const minutes = b.endMinute - b.startMinute
    const { pieces, leftover } = placeEarliest(minutes, b.startMinute, window, occupied)
    for (const p of pieces) occupied.push(p)
    if (pieces.length === 0) {
      unscheduled.push({ id: b.id, taskId: b.taskId, minutes })
      continue
    }
    const after = pieces.map((p, i) => ({
      id: pieces.length === 1 ? b.id : `${b.id}#${i + 1}`,
      startMinute: p.startMinute,
      endMinute: p.endMinute,
    }))
    for (const a of after) {
      placed.push({
        id: a.id,
        taskId: b.taskId,
        date: b.date,
        startMinute: a.startMinute,
        endMinute: a.endMinute,
        pinned: false,
      })
    }
    moved.push({
      id: b.id,
      taskId: b.taskId,
      before: { startMinute: b.startMinute, endMinute: b.endMinute },
      after,
    })
    if (leftover > 0) unscheduled.push({ id: b.id, taskId: b.taskId, minutes: leftover })
  }

  const kept = day.filter((b) => !moving.has(b.id))
  const next = [...kept, ...placed].sort(byStart)
  return {
    trigger: 'conflict',
    blocks: next,
    moved,
    unscheduled,
    skippedReason: null,
    undo: {
      restore: hit.map((b) => ({ ...b })),
      remove: placed.map((b) => ({
        date: b.date,
        startMinute: b.startMinute,
        endMinute: b.endMinute,
      })),
    },
    summary: [
      ...moved.map(noteOf),
      ...unscheduled.map(
        (u): RescheduleNote => ({
          key: 'planner.reschedule.unscheduled',
          taskId: u.taskId,
          minutes: u.minutes,
        }),
      ),
    ],
  }
}

/**
 * Task `finishedId` was completed early, freeing the end of its block. Following own, unpinned blocks that
 * run back to back move forward to close the freed time, and the chain stops at the first gap of
 * {@link EARLY_FINISH_STOP_GAP_MINUTES} or more, a meeting, or a pinned block.
 *
 * `freedFrom` is the minute the learner actually stopped; blocks after it slide up.
 */
export function rescheduleOnEarlyFinish(
  blocks: readonly PlanBlockRow[],
  finishedId: string,
  freedFrom: number,
  window: DayWindow,
  settings: RescheduleSettings = {},
): RescheduleResult {
  const day = blocks.filter((b) => b.date === window.date && validBlock(b))
  const finished = day.find((b) => b.id === finishedId)
  if (!finished) return nothing('early-finish', day, 'The finished block is not on this day.')
  if (window.past) return nothing('early-finish', day, 'Past days never move.')
  if (settings.onEarlyFinish === false)
    return nothing('early-finish', day, 'Rescheduling on early finish is turned off.')
  if (settings.skipOnce) return nothing('early-finish', day, 'Skipped once.')

  const freed = Math.min(Math.max(freedFrom, finished.startMinute), finished.endMinute)
  const rest = day.filter((b) => b.id !== finished.id)
  const later = rest.filter((b) => b.startMinute >= finished.endMinute).sort(byStart)
  const fixedBusy = [...window.busy].sort(byStart)

  const moved: MovedBlock[] = []
  const next: PlanBlockRow[] = rest
    .filter((b) => b.startMinute < finished.endMinute)
    .map((b) => ({ ...b }))
  let cursor = freed
  let previousEnd = finished.endMinute
  let chain = true

  for (const b of later) {
    if (!chain) {
      next.push({ ...b })
      continue
    }
    const gap = b.startMinute - previousEnd
    if (gap >= EARLY_FINISH_STOP_GAP_MINUTES || b.pinned) {
      chain = false
      next.push({ ...b })
      continue
    }
    const length = b.endMinute - b.startMinute
    const start = Math.max(cursor, window.startMinute, window.notBeforeMinute ?? 0)
    // A meeting in the way ends the slide: the block stays where it is.
    const target = { startMinute: start, endMinute: start + length }
    const blockedByBusy = fixedBusy.some((m) => overlaps(m, target))
    const blockedByPinned = next.some((o) => overlaps(o, target))
    if (blockedByBusy || blockedByPinned || start >= b.startMinute) {
      chain = false
      next.push({ ...b })
      continue
    }
    moved.push({
      id: b.id,
      taskId: b.taskId,
      before: { startMinute: b.startMinute, endMinute: b.endMinute },
      after: [{ id: b.id, startMinute: target.startMinute, endMinute: target.endMinute }],
    })
    next.push({ ...b, startMinute: target.startMinute, endMinute: target.endMinute })
    previousEnd = b.endMinute
    cursor = target.endMinute
  }

  if (moved.length === 0) {
    return nothing(
      'early-finish',
      [...next, finished],
      'No back-to-back block follows the freed time.',
    )
  }
  // The finished block ends where the learner stopped; that frees the time the others slid into.
  const shortened: PlanBlockRow[] =
    freed > finished.startMinute ? [{ ...finished, endMinute: freed }] : []
  const originals = day.filter((b) => moved.some((m) => m.id === b.id)).map((b) => ({ ...b }))
  return {
    trigger: 'early-finish',
    blocks: [...next, ...shortened].sort(byStart),
    moved,
    unscheduled: [],
    skippedReason: null,
    undo: {
      restore: originals,
      remove: moved.map((m) => ({
        date: window.date,
        startMinute: m.after[0]!.startMinute,
        endMinute: m.after[0]!.endMinute,
      })),
    },
    summary: moved.map(noteOf),
  }
}

/**
 * Undo a reschedule: the blocks it moved go back, the pieces it created are removed, and the learner's own
 * change stays because it is not part of the undo record.
 */
export function undoReschedule(
  blocks: readonly PlanBlockRow[],
  undo: RescheduleUndo,
): PlanBlockRow[] {
  // Blocks the move put somewhere are found by where they are. The learner's own block is never in the list.
  const at = new Set(undo.remove.map((r) => `${r.date}|${r.startMinute}|${r.endMinute}`))
  const keep = blocks.filter((b) => !at.has(`${b.date}|${b.startMinute}|${b.endMinute}`))
  return [...keep, ...undo.restore.map((b) => ({ ...b }))].sort(byStart)
}
