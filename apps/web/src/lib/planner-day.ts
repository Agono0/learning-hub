/**
 * Per-device storage for the planner day surfaces (spec 08.05, AMB-501/504/506).
 *
 * The energy fit, the night guard preferences and the exam windows are read and written through
 * this one file so the keys and their shapes have a single home.
 *
 * They are stored twice on purpose. localStorage is the copy that is always there, so a planner page
 * paints on the first frame and still works with no network; `/api/planner/day-store` (migration 525,
 * handler `src/server/handlers/planner/day-store`) is the copy that follows the person to their next
 * device. Writes go to both: the local write is synchronous and cannot fail the UI, the server write
 * is fired and forgotten, and `hydratePlannerDay()` pulls a server copy over the local one on mount
 * only when the row's `updatedAt` is newer than the local write (each local document keeps its write
 * time beside it). A failed server write leaves the local copy correct and the next hydrate
 * reconciles, and an edit made while that write was failing is not thrown away by the older row the
 * next mount pulls.
 *
 * Nothing here throws on bad JSON: a stored value that does not parse is treated as absent, so a
 * half-written key cannot break the planner page.
 */
import type { FocusRating } from '@learning-hub/core/planner/energy'
import { defaultEnergyCurve } from '@learning-hub/core/planner/energy'
import type { type NightGuardPrefs } from '@learning-hub/core/planner/night-guard'
import type { type PlanWindow } from '@learning-hub/core/planner/windows'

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

/** The three documents the server row holds, and the local key each one lives under. */
export type PlannerDayServerKey = 'energyFit' | 'guard' | 'windows'

const SERVER_TO_LOCAL: Record<PlannerDayServerKey, string> = {
  energyFit: ENERGY_FIT_KEY,
  guard: GUARD_PREFS_KEY,
  windows: WINDOWS_KEY,
}

const DAY_STORE_URL = '/api/planner/day-store'

/**
 * When the local copy of a server-mirrored document was last written, stored beside it. The route
 * returns the row's `updatedAt`, and this is what it is compared against: without it the mount
 * hydrate would replace a local edit whose PUT failed with the older row still on the server.
 */
const AT_SUFFIX = '.at.v1'

function writeMirrored(localKey: string, value: unknown): void {
  writeJson(localKey, value)
  writeJson(`${localKey}${AT_SUFFIX}`, Date.now())
}

/**
 * Push one document to the server row. Never throws: a planner toggle must not fail because the
 * network did, and the local copy already has the value.
 */
function mirrorToServer(key: PlannerDayServerKey, value: unknown): void {
  if (typeof window === 'undefined') return
  try {
    void fetch(DAY_STORE_URL, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ key, value }),
      credentials: 'same-origin',
      keepalive: true,
    }).catch(() => {
      // Offline or signed out: the local copy stands, the next hydrate reconciles.
    })
  } catch {
    // A blocked fetch (sandboxed frame) is the same case as offline.
  }
}

/**
 * Pull the server copies over the local ones. Called once on mount by the planner cards, so a
 * person who set a guard time on their phone sees it on the laptop. A key the server has never
 * stored is left alone, so a fresh device keeps its defaults rather than being emptied.
 */
export async function hydratePlannerDay(): Promise<void> {
  if (typeof window === 'undefined') return
  try {
    const res = await fetch(DAY_STORE_URL, { credentials: 'same-origin' })
    if (!res.ok) return
    const body = (await res.json()) as {
      entries?: { key: string; value: unknown; updatedAt?: string }[]
    }
    for (const entry of body.entries ?? []) {
      const local = SERVER_TO_LOCAL[entry.key as PlannerDayServerKey]
      if (!local) continue
      // The server copy wins only when it is newer than the local write. A row with no readable
      // `updatedAt` cannot be shown to be newer, so the local copy stands.
      const serverAt = entry.updatedAt ? Date.parse(entry.updatedAt) : Number.NaN
      if (!Number.isFinite(serverAt)) continue
      const localAt = readJson<number>(`${local}${AT_SUFFIX}`) ?? 0
      if (serverAt <= localAt) continue
      writeJson(local, entry.value)
      writeJson(`${local}${AT_SUFFIX}`, serverAt)
    }
  } catch {
    // Offline: the local copy is what the page paints with.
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
  writeMirrored(GUARD_PREFS_KEY, prefs)
  mirrorToServer('guard', prefs)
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
  writeMirrored(WINDOWS_KEY, windows)
  mirrorToServer('windows', windows)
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
export function readStoredFit(): {
  points: { hour: number; value: number }[]
  sessions: number
  isDefault: boolean
} | null {
  const stored = readJson<{
    points: { hour: number; value: number }[]
    sessions: number
    isDefault: boolean
  }>(ENERGY_FIT_KEY)
  if (!stored || !Array.isArray(stored.points) || stored.points.length !== 24) return null
  return stored
}

export function writeStoredFit(fit: {
  points: { hour: number; value: number }[]
  sessions: number
  isDefault: boolean
}): void {
  writeMirrored(ENERGY_FIT_KEY, fit)
  mirrorToServer('energyFit', fit)
}

/** Reset the fit: the learner is back on the default curve until enough new ratings arrive. */
export function clearStoredFit(): void {
  // Stamped like any other write: a clear is newer than the fit the server still holds, so the next
  // hydrate must not bring the cleared fit back.
  writeMirrored(ENERGY_FIT_KEY, null)
}
