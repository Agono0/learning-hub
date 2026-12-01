/**
 * Performance budget for a designed surface (DSG-406).
 *
 * Budgets are stated per reference device, widgets below the fold mount lazily with a preload
 * margin, live widgets refresh no faster than once every five seconds while visible and pause when
 * hidden, and the surface degrades only after sustained low frame rate: fewer animations, fewer
 * live updates, no heavy previews. Marks stay local unless the user exports them.
 */

export interface Budget {
  interactiveMs: number
  minFps: number
  maxLongTaskMs: number
}

/** 30-widget layout on the reference laptop and on a mid range phone. */
export const PERF_BUDGETS: Record<'laptop' | 'midRangePhone', Budget> = {
  laptop: { interactiveMs: 1500, minFps: 55, maxLongTaskMs: 100 },
  midRangePhone: { interactiveMs: 3000, minFps: 55, maxLongTaskMs: 100 },
}

/** Lazy mount margin below the fold, and the reserved height that keeps the grid stable (rule 2). */
export const LAZY_PRELOAD_PX = 200
/** Live widgets refresh at most this often while visible (rule 3). */
export const LIVE_REFRESH_MIN_MS = 5000
/** Degradation triggers after this long under the floor (rule 4). */
export const DEGRADE_FPS = 40
export const DEGRADE_WINDOW_MS = 3000
/** Local ring buffer for marks; nothing leaves the device unless exported (rule 6). */
export const PERF_MARKS_CAP = 200

export function withinBudget(
  budget: Budget,
  measured: { interactiveMs: number; fps: number; longestTaskMs: number },
): boolean {
  return (
    measured.interactiveMs <= budget.interactiveMs &&
    measured.fps >= budget.minFps &&
    measured.longestTaskMs <= budget.maxLongTaskMs
  )
}

/** A widget mounts when it comes within the preload margin, and keeps its height either way. */
export function shouldMount(input: {
  distanceBelowFoldPx: number
  mounted: boolean
  reservedHeightPx: number
}): { mount: boolean; reservedHeightPx: number } {
  return {
    mount: input.mounted || input.distanceBelowFoldPx <= LAZY_PRELOAD_PX,
    reservedHeightPx: input.reservedHeightPx,
  }
}

/** Refresh timing: never faster than the floor, and never at all while hidden (rule 3). */
export function nextRefreshDelay(input: {
  visible: boolean
  sinceLastRefreshMs: number
  intervalMs: number
}): number | null {
  if (!input.visible) return null
  const interval = Math.max(LIVE_REFRESH_MIN_MS, input.intervalMs)
  return Math.max(0, interval - input.sinceLastRefreshMs)
}

export interface DegradationInput {
  /** Frames per second samples, oldest first, covering at least the degrade window. */
  samples: readonly number[]
  /** How much wall time the samples cover. */
  windowMs: number
  alreadyDegraded: boolean
}

export interface Degradation {
  degrade: boolean
  /** True only on the transition, so the surface says so once (rule 4). */
  announceOnce: boolean
}

/** Sustained low frame rate, not a single dip, turns non-essential motion off. */
export function degradation(input: DegradationInput): Degradation {
  if (input.alreadyDegraded) return { degrade: true, announceOnce: false }
  const sustained =
    input.windowMs >= DEGRADE_WINDOW_MS &&
    input.samples.length > 0 &&
    input.samples.every((fps) => fps < DEGRADE_FPS)
  return { degrade: sustained, announceOnce: sustained }
}

/** A heavy or 3D widget renders a static preview until the user interacts with it (rule 5). */
export function heavyWidgetState(input: {
  heavy: boolean
  interacted: boolean
}): 'static-preview' | 'live' {
  return input.heavy && !input.interacted ? 'static-preview' : 'live'
}

export interface PerfMark {
  surface: string
  widgetId: string
  renderMs: number
  at: number
}

/** Keep the newest marks in a fixed ring buffer. */
export function recordMark(marks: readonly PerfMark[], mark: PerfMark): PerfMark[] {
  return [mark, ...marks].slice(0, PERF_MARKS_CAP)
}

/** Slowest widgets first, for the diagnostics table (rule 7). */
export function slowestWidgets(
  marks: readonly PerfMark[],
  limit = 10,
): Array<{ widgetId: string; renderMs: number }> {
  const totals = new Map<string, number>()
  for (const mark of marks)
    totals.set(mark.widgetId, Math.max(totals.get(mark.widgetId) ?? 0, mark.renderMs))
  return [...totals.entries()]
    .map(([widgetId, renderMs]) => ({ widgetId, renderMs }))
    .sort((a, b) => b.renderMs - a.renderMs)
    .slice(0, limit)
}
