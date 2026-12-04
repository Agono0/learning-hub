'use client'

/**
 * Device-local memory of recent field values (SET-3, OBS-004). The store is the plain record
 * `core/cognitive/defaults` defines; this file persists it in localStorage and nothing else. Whether
 * a screen uses it at all is the stored `cognitive.remember-recent` setting, read by the caller.
 */
import {
  recordRecentValue,
  resetDefaults,
  type RecentStore,
} from '@learning-hub/core/cognitive/defaults'

export const RECENT_VALUES_KEY = 'lh.recent-values'

/** The stored record. An unreadable, missing or malformed value is an empty store. */
export function readRecentStore(): RecentStore {
  if (typeof window === 'undefined') return resetDefaults()
  try {
    const raw = window.localStorage.getItem(RECENT_VALUES_KEY)
    if (!raw) return resetDefaults()
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return resetDefaults()
    return parsed as RecentStore
  } catch {
    return resetDefaults()
  }
}

/** Remembers one value for a field and returns the new store. A full or blocked disk keeps the old one. */
export function rememberRecentValue(field: string, value: string): RecentStore {
  const next = recordRecentValue(readRecentStore(), field, value, Date.now())
  try {
    window.localStorage.setItem(RECENT_VALUES_KEY, JSON.stringify(next))
  } catch {
    return readRecentStore()
  }
  return next
}
