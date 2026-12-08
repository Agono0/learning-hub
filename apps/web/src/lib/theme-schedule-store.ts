'use client'

/**
 * Device half of the dark-mode schedule (THM-002).
 *
 * The theme preference itself already lives outside the settings registry
 * (`lh-theme`, mirrored to `user_settings.theme`), so the schedule lives beside
 * it rather than in a second system: `lh-theme-schedule` holds the two wall
 * clock times, `lh-theme-override` holds a manual choice and when it was made.
 *
 * The decisions are all in `@learning-hub/core` (`theme-schedule`); this module
 * only reads and writes the two keys and hands the resolver the current zone.
 * Every function takes its storage and its clock as arguments with real
 * defaults, so the tests exercise them without a browser.
 */

import {
  DEFAULT_DARK_SCHEDULE,
  normalizeSchedule,
  resolveScheduledTheme,
  type DarkSchedule,
  type ScheduledTheme,
  type ThemeOverride,
} from '@learning-hub/core/settings/theme-schedule'

export const THEME_SCHEDULE_KEY = 'lh-theme-schedule'
export const THEME_OVERRIDE_KEY = 'lh-theme-override'
/** Fired on every write so an open settings page re-renders without a reload. */
export const THEME_SCHEDULE_CHANGE_EVENT = 'lh-theme-schedule-change'

/** The smallest storage surface the module needs, so a test can pass its own. */
export interface KeyValueStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

function defaultStore(): KeyValueStore | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function readJson(store: KeyValueStore | null, key: string): unknown {
  if (!store) return null
  try {
    const raw = store.getItem(key)
    return raw === null ? null : JSON.parse(raw)
  } catch {
    return null
  }
}

/** The stored schedule, or the default window when nothing valid is stored. */
export function readSchedule(store: KeyValueStore | null = defaultStore()): DarkSchedule {
  const raw = readJson(store, THEME_SCHEDULE_KEY)
  return normalizeSchedule(raw)
}

export function writeSchedule(
  schedule: DarkSchedule,
  store: KeyValueStore | null = defaultStore(),
): DarkSchedule {
  const next = normalizeSchedule(schedule)
  if (store) {
    try {
      store.setItem(THEME_SCHEDULE_KEY, JSON.stringify(next))
    } catch {
      // ignore storage restrictions
    }
  }
  notify()
  return next
}

/** The stored manual override, or null when there is none or it is unreadable. */
export function readOverride(store: KeyValueStore | null = defaultStore()): ThemeOverride | null {
  const raw = readJson(store, THEME_OVERRIDE_KEY)
  if (!raw || typeof raw !== 'object') return null
  const { mode, at } = raw as { mode?: unknown; at?: unknown }
  if (mode !== 'light' && mode !== 'dark') return null
  const when = typeof at === 'string' || typeof at === 'number' ? new Date(at) : null
  if (!when || Number.isNaN(when.getTime())) return null
  return { mode, at: when }
}

export function writeOverride(
  mode: 'light' | 'dark',
  at: Date = new Date(),
  store: KeyValueStore | null = defaultStore(),
): ThemeOverride {
  const override: ThemeOverride = { mode, at }
  if (store) {
    try {
      store.setItem(THEME_OVERRIDE_KEY, JSON.stringify({ mode, at: at.toISOString() }))
    } catch {
      // ignore storage restrictions
    }
  }
  notify()
  return override
}

export function clearOverride(store: KeyValueStore | null = defaultStore()): void {
  if (store) {
    try {
      store.setItem(THEME_OVERRIDE_KEY, JSON.stringify(null))
    } catch {
      // ignore storage restrictions
    }
  }
  notify()
}

function notify(): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event(THEME_SCHEDULE_CHANGE_EVENT))
}

/** The zone the schedule is read in. It follows the device, which follows the user. */
export function currentZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    return 'UTC'
  }
}

/** What the schedule says right now, with any live override applied. */
export function resolveNow(
  options: {
    schedule?: DarkSchedule
    override?: ThemeOverride | null
    at?: Date
    timeZone?: string
    store?: KeyValueStore | null
  } = {},
): ScheduledTheme {
  const store = options.store === undefined ? defaultStore() : options.store
  return resolveScheduledTheme(
    options.schedule ?? readSchedule(store),
    options.override === undefined ? readOverride(store) : options.override,
    options.at ?? new Date(),
    options.timeZone ?? currentZone(),
  )
}

/** Milliseconds until the next switch, for the timer that re-applies the theme. */
export function msUntilNextSwitch(
  options: { at?: Date; timeZone?: string; store?: KeyValueStore | null } = {},
): number {
  const at = options.at ?? new Date()
  const next = resolveNow({ ...options, at }).nextSwitch.getTime()
  return Math.max(0, next - at.getTime())
}

export { DEFAULT_DARK_SCHEDULE }
export type { DarkSchedule, ScheduledTheme, ThemeOverride }
