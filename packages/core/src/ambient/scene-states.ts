/**
 * The states a /scene session lands in besides "a scene was chosen and it plays" (spec 08, files
 * 74, 79, 83, 87, 55 and 66). Pure rules; the screen and the page read them and nothing here
 * touches a DOM.
 *
 * Ids named in a comment sit on the line that enforces them. An id that is not in this file or in
 * the component that calls it is not enforced by this slice.
 */

/** AMB-7203 rule 3, AMB-8101 rule 3: a third failure in a row offers no further retry. */
export const SCENE_RETRY_LIMIT = 3

export type RetryOffer = 'retry' | 'none'

/**
 * AMB-7203 rule 1 and AMB-8101 rule 1: a failure offers one more try started by the user.
 * AMB-7203 rule 2 and AMB-8101 rule 2: nothing here schedules a retry, so there is no timer to
 * test for; the page reads this once per render and the user's tap is the only caller of refetch.
 */
export function retryOffer(failures: number): RetryOffer {
  return failures >= SCENE_RETRY_LIMIT ? 'none' : 'retry'
}

export type SceneRestore<T extends { id: string }> =
  | { kind: 'saved'; row: T }
  | { kind: 'first'; row: T }
  | { kind: 'saved-missing' }
  | { kind: 'empty' }

/**
 * Which scene the screen opens on. A saved choice that is no longer installed is never swapped for
 * another scene (AMB-7201 rule 3: no silent substitute; AMB-5802 rule 5: never picks another
 * installed scene in place of the removed one). With no saved choice at all the first installed
 * scene opens, which is the first-run path.
 */
export function restoreScene<T extends { id: string }>(
  savedId: string | null,
  rows: readonly T[],
): SceneRestore<T> {
  if (rows.length === 0) return { kind: 'empty' }
  if (savedId === null || savedId === '') return { kind: 'first', row: rows[0] as T }
  const saved = rows.find((row) => row.id === savedId)
  return saved ? { kind: 'saved', row: saved } : { kind: 'saved-missing' }
}

/** AMB-7700 rule 1: the line appears at 15 percent. */
export const LOW_BATTERY_LINE_PERCENT = 15

export interface LowBatteryRequest {
  /** Null when the platform shows no level. */
  percent: number | null
  /** True while the device is on a charger, when the platform says so. */
  charging: boolean | null
  /** True once the line has been shown in this session. */
  shown: boolean
}

/**
 * Whether the one low battery line shows. Once shown it stays shown for the session and never
 * repeats (AMB-7700 rule 2, AMB-7703 rules 2 and 3), and a charge above the threshold says nothing
 * (AMB-7703 rule 1). The result carries no percentage (AMB-7703 rule 4) and no instruction to
 * charge (AMB-7702 rule 3, AMB-7704 rule 1). It never ends or changes the session (AMB-7700
 * rule 4, AMB-7702 rules 2 and 4): this function has no way to say so.
 */
export function lowBatteryLine(req: LowBatteryRequest): boolean {
  if (req.shown) return true
  if (req.percent === null || req.charging === true) return false
  return req.percent <= LOW_BATTERY_LINE_PERCENT
}

/**
 * Seconds elapsed from readings of a monotonic clock (`performance.now()`), so a change of the wall
 * clock, a daylight saving jump or a zone change cannot move it (AMB-5300 rules 1 and 2, AMB-5303
 * rule 1). `bankedMs` is the time of the spans already finished; `runStartMs` is when the current
 * span began, or null while paused. A pause holds the value (AMB-5303 rule 5).
 */
export function elapsedSeconds(bankedMs: number, runStartMs: number | null, nowMs: number): number {
  const live = runStartMs === null ? 0 : Math.max(0, nowMs - runStartMs)
  return Math.floor((bankedMs + live) / 1000)
}

/** AMB-5303 rule 4: never a negative remaining time. */
export function remainingSeconds(total: number, elapsed: number): number {
  return Math.max(0, total - elapsed)
}

export type SceneLayout = 'full' | 'essentials' | 'minutes-only'

/** Below this width the screen keeps the timer, the pause control and the scene name (AMB-6401). */
export const ESSENTIALS_MAX_WIDTH_PX = 319

/** Below this width or height the timer shows minutes and says the seconds are hidden (AMB-6403). */
export const MINUTES_ONLY_MAX_WIDTH_PX = 239
export const MINUTES_ONLY_MAX_HEIGHT_PX = 299

/**
 * AMB-6401 rule 1 and AMB-6403 rule 2. The session runs at every size (AMB-6403 rule 1) and the
 * screen never refuses to start in a small window (AMB-6403 rule 4): this only decides what is
 * drawn, never whether the session exists.
 */
export function sceneLayout(width: number, height: number): SceneLayout {
  if (width <= MINUTES_ONLY_MAX_WIDTH_PX || height <= MINUTES_ONLY_MAX_HEIGHT_PX) {
    return 'minutes-only'
  }
  if (width <= ESSENTIALS_MAX_WIDTH_PX) return 'essentials'
  return 'full'
}
