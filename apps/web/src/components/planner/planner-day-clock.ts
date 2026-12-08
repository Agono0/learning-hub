/**
 * The planner's one clock, as rules rather than markup (direction B, "one clock").
 *
 * Two questions this file answers, both without a DOM so both can be tested:
 * where a minute sits on the day rail, and which single action the day is asking for right now.
 *
 * The window is the same 06:00-23:00 the reschedule route writes in (`WINDOW` in TodayBlocksCard),
 * so the picture and the writes cannot disagree about where a block may go.
 */

/** The hours the rail draws: a study day, not a whole day. */
export const CLOCK_WINDOW = { startMinute: 6 * 60, endMinute: 23 * 60 } as const

/** Hour lines, spaced unevenly at the ends so the last hour is drawn where the day ends. */
export const CLOCK_TICKS = [6, 9, 12, 15, 18, 21, 23] as const

export interface ClockWindow {
  startMinute: number
  endMinute: number
}

/** A minute since midnight as a percentage of the rail, clamped to it. */
export function clockPercent(minute: number, window: ClockWindow = CLOCK_WINDOW): number {
  const span = window.endMinute - window.startMinute
  if (span <= 0) return 0
  const raw = ((minute - window.startMinute) / span) * 100
  return Math.min(100, Math.max(0, raw))
}

/** Whether the rail can draw this minute at all: the now line only appears inside the window. */
export function clockVisible(minute: number, window: ClockWindow = CLOCK_WINDOW): boolean {
  return minute >= window.startMinute && minute <= window.endMinute
}

/** A band's height as a percentage of the rail, never below zero. */
export function clockHeight(
  startMinute: number,
  endMinute: number,
  window: ClockWindow = CLOCK_WINDOW,
): number {
  const span = window.endMinute - window.startMinute
  if (span <= 0) return 0
  return Math.max(0, ((endMinute - startMinute) / span) * 100)
}

/** The least a band is drawn at, in pixels, so a 15-minute block is still a thing you can see. */
export const CLOCK_MIN_BAND_PX = 20

export interface ClockBlockLike {
  id: string | number
  startMinute: number
  endMinute: number
  /** `done` and `in-progress` are set by the focus screen; null reads as planned. */
  status?: string | null
}

export type PrimaryActionKind = 'start' | 'plan'

export interface PrimaryAction {
  kind: PrimaryActionKind
  /** The block the action starts, when the action is `start`. */
  blockId?: string
}

/**
 * The one action the day asks for:
 *
 *  1. `start` - a block is already running, or the next one has not ended yet. Time is the one
 *     thing a planner cannot give back, so a block that is due beats everything else.
 *  2. `plan` - nothing is left to start today: the week is the surface that still has work to do.
 *
 * There is deliberately no "Close the day" here. `POST /api/study-days` refuses a study day that has
 * not ended ("a study day closes only after it ends"), so a Close button on today would be a control
 * that cannot land. The close-out lives where it can write: `CloseOutCard`, which the planner shows
 * at the top of this panel exactly when a finished day is still waiting for it.
 */
export function primaryAction(input: {
  blocks: readonly ClockBlockLike[]
  nowMinute: number
}): PrimaryAction {
  const ordered = [...input.blocks].sort((a, b) => a.startMinute - b.startMinute)
  const running = ordered.find((block) => block.status === 'in-progress')
  if (running) return { kind: 'start', blockId: String(running.id) }
  const next = ordered.find((block) => block.status !== 'done' && block.endMinute > input.nowMinute)
  if (next) return { kind: 'start', blockId: String(next.id) }
  return { kind: 'plan' }
}

/**
 * The day's numbers, as the panel states them: minutes planned, minutes done, blocks left.
 * Done counts what a block actually ran (a finished block with no recorded seconds counts its
 * planned length), which is the same rule the page used before the rewrite.
 */
export interface DayMeasureLike extends ClockBlockLike {
  minutes: number
  actualSeconds?: number | null
  partialSeconds?: number | null
}

export function dayMeasures(blocks: readonly DayMeasureLike[]): {
  planned: number
  done: number
  left: number
} {
  let planned = 0
  let done = 0
  let left = 0
  for (const block of blocks) {
    planned += block.minutes
    if (block.status !== 'done') {
      left += 1
      continue
    }
    const seconds = block.actualSeconds ?? 0
    done += seconds > 0 ? Math.max(1, Math.floor(seconds / 60)) : block.minutes
  }
  return { planned, done, left }
}
