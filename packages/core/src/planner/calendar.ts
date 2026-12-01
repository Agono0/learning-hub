/**
 * Calendar conflicts in the daily plan (spec 08 AMB-505). Pure rules over the
 * busy periods a calendar feed already expanded for the day.
 *
 * The plan never writes to a calendar (rule 4): nothing here can, because it
 * takes periods in and gives a plan out. Event titles never appear in what this
 * module returns, only times, so a calendar the user keeps hidden stays hidden
 * (rule 1).
 */

/** Rule 2: an overlap has to be longer than five minutes to count. */
export const CONFLICT_MIN_OVERLAP_MINUTES = 5

/** One busy period of the day, in local minutes from midnight. */
export interface BusyPeriod {
  startMinute: number
  endMinute: number
  /** True when the calendar marks it busy. Only busy periods block (rule 6). */
  busy: boolean
  /** True for an all-day marker, which blocks the day only when marked busy. */
  allDay?: boolean
}

/** One block the plan wants to place. */
export interface PlannedBlock {
  id: string
  startMinute: number
  minutes: number
  /** A block the user pinned keeps its time even when it conflicts (rule 3 exception). */
  pinned?: boolean
}

export interface Conflict {
  blockId: string
  /** How many minutes of the block fall inside busy time. */
  overlapMinutes: number
}

/** Minutes of overlap between two intervals; zero when they do not touch. */
function overlap(aStart: number, aEnd: number, bStart: number, bEnd: number): number {
  return Math.max(0, Math.min(aEnd, bEnd) - Math.max(aStart, bStart))
}

/**
 * Rule 6: an all-day marker blocks the whole day when the calendar marks it busy,
 * and nothing when it does not.
 */
export function allDayBlocksDay(periods: readonly BusyPeriod[]): boolean {
  return periods.some((period) => period.allDay === true && period.busy)
}

/**
 * Rule 2: the conflicts of one block. An overlap of five minutes or less is not a
 * conflict, and a period the calendar does not mark busy never conflicts.
 */
export function conflictsFor(block: PlannedBlock, busy: readonly BusyPeriod[]): Conflict | null {
  if (allDayBlocksDay(busy)) {
    return { blockId: block.id, overlapMinutes: block.minutes }
  }
  const blockEnd = block.startMinute + block.minutes
  let total = 0
  for (const period of busy) {
    if (!period.busy) continue
    total += overlap(block.startMinute, blockEnd, period.startMinute, period.endMinute)
  }
  if (total <= CONFLICT_MIN_OVERLAP_MINUTES) return null
  return { blockId: block.id, overlapMinutes: total }
}

/** True when a block of this length sits between the periods without a conflict. */
function fits(startMinute: number, minutes: number, busy: readonly BusyPeriod[]): boolean {
  return conflictsFor({ id: 'probe', startMinute, minutes }, busy) === null
}

/**
 * Rule 3: the next slot that fits, searched forward in fifteen-minute steps to
 * the end of the day. Nothing is invented past the end of the day: a block that
 * does not fit comes back as `null`, so the plan can say so instead of quietly
 * pushing work into the night.
 */
export function nextFreeSlot(
  block: PlannedBlock,
  busy: readonly BusyPeriod[],
  dayEndMinute = 24 * 60,
): number | null {
  const step = 15
  for (let start = block.startMinute + step; start + block.minutes <= dayEndMinute; start += step) {
    if (fits(start, block.minutes, busy)) return start
  }
  return null
}

export interface ReplanResult {
  /** Blocks in their final places, in start order. */
  blocks: PlannedBlock[]
  /** Rule 3: what moved, for the conflict summary. */
  moved: { id: string; from: number; to: number }[]
  /** Blocks that could not be placed today. The plan says so rather than hiding them. */
  unplaced: string[]
}

/**
 * Rule 3: move the blocks that conflict into the next slot that fits and list
 * every move. A pinned block is never moved; it is reported as unplaced instead,
 * so the summary can show the clash the user chose to keep.
 */
export function replanAroundBusy(
  blocks: readonly PlannedBlock[],
  busy: readonly BusyPeriod[],
  dayEndMinute = 24 * 60,
): ReplanResult {
  const placed: PlannedBlock[] = []
  const moved: { id: string; from: number; to: number }[] = []
  const unplaced: string[] = []
  const ordered = [...blocks].sort((a, b) => a.startMinute - b.startMinute)
  for (const block of ordered) {
    const taken: BusyPeriod[] = [
      ...busy,
      ...placed.map((p) => ({
        startMinute: p.startMinute,
        endMinute: p.startMinute + p.minutes,
        busy: true,
      })),
    ]
    const conflict = conflictsFor(block, taken)
    if (!conflict) {
      placed.push(block)
      continue
    }
    if (block.pinned) {
      placed.push(block)
      unplaced.push(block.id)
      continue
    }
    const next = nextFreeSlot(block, taken, dayEndMinute)
    if (next === null) {
      unplaced.push(block.id)
      continue
    }
    moved.push({ id: block.id, from: block.startMinute, to: next })
    placed.push({ ...block, startMinute: next })
  }
  return { blocks: placed.sort((a, b) => a.startMinute - b.startMinute), moved, unplaced }
}
