/**
 * The device-local relock settings (spec 27.107, ENC-1052 rule 1). A stored value that is not one of
 * the choices falls back to the default through `normaliseRelock`, so a stale or hand-edited value
 * cannot leave the vault open for an hour.
 */
import {
  DEFAULT_RELOCK,
  normaliseRelock,
  type RelockSettings,
} from '@learning-hub/core/private-vault/relock'

export const RELOCK_STORAGE_KEY = 'lh-vault-relock'

export function readRelockSettings(): RelockSettings {
  if (typeof window === 'undefined') return DEFAULT_RELOCK
  try {
    const raw = window.localStorage.getItem(RELOCK_STORAGE_KEY)
    return raw ? normalizeRelock(JSON.parse(raw)) : DEFAULT_RELOCK
  } catch {
    return DEFAULT_RELOCK
  }
}

export function saveRelockSettings(settings: RelockSettings): RelockSettings {
  const clean = normalizeRelock(settings)
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(RELOCK_STORAGE_KEY, JSON.stringify(clean))
    } catch {
      // Private-mode storage quota: the screen keeps working without persistence.
    }
  }
  return clean
}
