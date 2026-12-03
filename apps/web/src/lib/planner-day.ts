/**
 * Per-device storage for the planner day surfaces (spec 08.05, AMB-501/504/506).
 *
 * The energy toggle, the night guard preferences and the exam windows live in localStorage for now,
 * the same way the dashboard layout does (`dashboard-layout.ts`). They are read and written through
 * this one file so the keys and their shapes have a single home, and so the move to a server row is
 * one file plus a route rather than a hunt through components.
 *
 * Nothing here throws on bad JSON: a stored value that does not parse is treated as absent, so a
 * half-written key cannot break the planner page.
 */
import type { FocusRating } from '@learning-hub/core'
import { defaultEnergyCurve, type NightGuardPrefs, type PlanWindow } from '@learning-hub/core'

export const ENERGY_ENABLED_KEY = 'lh.planner.energy.enabled.v1'
export const ENERGY_FIT_KEY = 'lh.planner.energy.fit.v1'
export const GUARD_PREFS_KEY = 'lh.planner.nightGuard.v1'
export const WINDOWS_KEY = 'lh.planner.windows.v1'

function readJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return null
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return
  try {
    if (value === null || value === undefined) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // A full or blocked storage keeps the session working; only the preference is lost.
  }
}

/** Energy fit is on unless the learner turned it off (AMB-501 rule 5). */
export function readEnergyEnabled(): boolean {
  const stored = readJson<boolean>(ENERGY_ENABLED_KEY)
  return stored !== false
}

export function writeEnergyEnabled(enabled: boolean): void {
  writeJson(ENERGY_ENABLED_KEY, enabled)
}

/** The guard is on by default with the spec's stop time (AMB-504 rule 1). */
export function readGuardPrefs(): NightGuardPrefs {
  const stored = readJson<NightGuardPrefs>(GUARD_PREFS_KEY)
  const base: NightGuardPrefs = { stopTime: '23:30', enabled: true }
  if (!stored || typeof stored !== 'object') return base
  return {
    ...base,
    ...stored,
    stopTime: typeof stored.stopTime === 'string' ? stored.stopTime : base.stopTime,
    enabled: stored.enabled !== false,
  }
}

export function writeGuardPrefs(prefs: NightGuardPrefs): void {
  writeJson(GUARD_PREFS_KEY, prefs)
}

export function readWindows(): PlanWindow[] {
  const stored = readJson<PlanWindow[]>(WINDOWS_KEY)
  if (!Array.isArray(stored)) return []
  return stored.filter(
    (w): w is PlanWindow =>
      !!w &&
      typeof w.id === 'string' &&
      typeof w.name === 'string' &&
      typeof w.from === 'string' &&
      typeof w.to === 'string',
  )
}

export function writeWindows(windows: PlanWindow[]): void {
  writeJson(WINDOWS_KEY, windows)
}

/** One stored focus session, as much of it as the curve needs. */
export interface SessionRowForEnergy {
  startedAt: string
  rating?: number | null
}

/**
 * The ratings the curve fits from (AMB-501 rule 3): a session counts only when it was rated 1 to 5,
 * and its hour is the local hour it started. An unrated session is not a zero rating; it is simply
 * not evidence, so it is dropped rather than pulled toward the middle.
 */
export function ratingsFromSessions(sessions: readonly SessionRowForEnergy[]): FocusRating[] {
  const ratings: FocusRating[] = []
  for (const session of sessions) {
    const rating = session.rating
    if (rating !== 1 && rating !== 2 && rating !== 3 && rating !== 4 && rating !== 5) continue
    const at = new Date(session.startedAt)
    if (Number.isNaN(at.getTime())) continue
    ratings.push({ hour: at.getHours(), rating })
  }
  return ratings
}

/** A curve for a learner with no ratings yet, used for the empty state. */
export function emptyCurve() {
  return defaultEnergyCurve()
}

/**
 * The stored fit, kept beside the number of sessions behind it (AMB-501 rule 6). Keeping it means a
 * cleared fit stays cleared until enough new ratings arrive, instead of being recomputed the moment
 * the page reloads.
 */
export function readStoredFit(): { points: { hour: number; value: number }[]; sessions: number; isDefault: boolean } | null {
  const stored = readJson<{ points: { hour: number; value: number }[]; sessions: number; isDefault: boolean }>(
    ENERGY_FIT_KEY,
  )
  if (!stored || !Array.isArray(stored.points) || stored.points.length !== 24) return null
  return stored
}

export function writeStoredFit(fit: {
  points: { hour: number; value: number }[]
  sessions: number
  isDefault: boolean
}): void {
  writeJson(ENERGY_FIT_KEY, fit)
}

/** Reset the fit: the learner is back on the default curve until enough new ratings arrive. */
export function clearStoredFit(): void {
  writeJson(ENERGY_FIT_KEY, null)
}
