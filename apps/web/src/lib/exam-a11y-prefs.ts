'use client'

/**
 * Device-local exam accessibility state (ARE-122 rule 5, ARE-126 rule 3).
 *
 * The aids a learner turns on and the self-check they run before a sitting are
 * both theirs alone: the aid choice is a device preference and the self-check
 * result is a measurement of this device, so neither is sent anywhere. Stored
 * under two keys, read once on mount, written on every change, and every read
 * tolerates a blocked or full store rather than throwing on a page that is
 * about to show an exam.
 */

export const AID_PREFS_KEY = 'exam.a11y.aids'
export const SELF_CHECK_KEY = 'exam.a11y.selfCheck'

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // A blocked or full store costs the learner the preference, never the exam.
  }
}

/** The aids this device last chose, as aid names. */
export function readAidPrefs(): string[] {
  const raw = readJson<unknown>(AID_PREFS_KEY, [])
  return Array.isArray(raw) ? raw.filter((name): name is string => typeof name === 'string') : []
}

export function writeAidPrefs(aids: readonly string[]): void {
  writeJson(AID_PREFS_KEY, [...aids])
}

/** What this device reported for each self-check, keyed by check id. */
export function readSelfCheck(): Record<string, boolean> {
  const raw = readJson<unknown>(SELF_CHECK_KEY, {})
  if (typeof raw !== 'object' || raw === null) return {}
  const out: Record<string, boolean> = {}
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === 'boolean') out[id] = value
  }
  return out
}

export function writeSelfCheck(results: Record<string, boolean>): void {
  writeJson(SELF_CHECK_KEY, results)
}
