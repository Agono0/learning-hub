/**
 * Auto scroll (spec 18/42 PTN-004).
 *
 * Off by default, and it stops the moment the reader touches the page or presses a key, because a page that
 * keeps moving under a reader who wants to stop is worse than no auto scroll at all. It is refused in an exam,
 * where the pace is not the reader's to set, and it is an opt-in for a reader who asked for less motion rather
 * than something they have to fight.
 */

/** The speeds offered, slowest first, in pixels a second. */
export const AUTO_SCROLL_SPEEDS = [8, 16, 24, 40, 64] as const

/** Speed 0 is off, which is what a reader who never asked for auto scroll has. */
export function autoScrollSpeed(stored: unknown): number {
  const n = typeof stored === 'number' ? stored : Number(stored)
  if (!Number.isFinite(n) || n <= 0) return 0
  const max = AUTO_SCROLL_SPEEDS[AUTO_SCROLL_SPEEDS.length - 1]!
  return Math.min(max, Math.max(AUTO_SCROLL_SPEEDS[0]!, n))
}

export interface AutoScrollContext {
  examMode?: boolean
  reducedMotion?: boolean
  /** True when the reader turned it on despite asking for less motion. */
  optedIn?: boolean
}

/** Whether auto scroll may run at all in this context. */
export function autoScrollAllowed(ctx: AutoScrollContext = {}): boolean {
  if (ctx.examMode === true) return false
  if (ctx.reducedMotion === true && ctx.optedIn !== true) return false
  return true
}

/**
 * The next offset after `elapsedMs`. It stops at the end instead of running past it, and reports that it
 * stopped so the control can turn itself off.
 */
export function nextScrollOffset(
  offset: number,
  speed: number,
  elapsedMs: number,
  max: number,
): { offset: number; atEnd: boolean } {
  const limit = Math.max(0, max)
  const current = Math.min(limit, Math.max(0, offset))
  if (speed <= 0 || elapsedMs <= 0) return { offset: current, atEnd: current >= limit }
  const moved = current + (speed * elapsedMs) / 1000
  if (moved >= limit) return { offset: limit, atEnd: true }
  return { offset: moved, atEnd: false }
}

/** A touch or a key pauses it; there is no gesture that means "keep going" other than turning it back on. */
export function pausesAutoScroll(input: 'touch' | 'key' | 'scroll'): boolean {
  return input === 'touch' || input === 'key'
}

/** The catalog key naming what the control is doing, so the state is readable rather than a bare icon. */
export function autoScrollStateKey(running: boolean): string {
  return running ? 'l6.reader.autoScroll.running' : 'l6.reader.autoScroll.paused'
}
