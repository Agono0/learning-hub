/**
 * The privacy settings side of the network inventory (PRM-057). Blocked categories live in the
 * settings store, and this module installs the guard into `@learning-hub/ai-adapters` so a
 * blocked category stops the call itself, not only the button that offers it.
 */
import { setNetworkGuard } from '@learning-hub/ai-adapters/src/network'
import { NETWORK_CATEGORIES, isBlocked } from '@learning-hub/core/permissions/network-inventory'
import { type NetworkCategory } from '@learning-hub/core/permissions/network-inventory'

export const BLOCKED_CATEGORIES_KEY = 'privacy.network.blocked'

/** Reads the stored setting, which is a comma joined list of category ids. */
export function parseBlocked(raw: string | null): NetworkCategory[] {
  if (!raw) return []
  const known = new Set<string>(NETWORK_CATEGORIES)
  return raw
    .split(',')
    .map((v) => v.trim())
    .filter((v): v is NetworkCategory => known.has(v))
}

/** Writes the list back in the form the setting holds. */
export function serializeBlocked(blocked: readonly NetworkCategory[]): string {
  return NETWORK_CATEGORIES.filter((c) => blocked.includes(c)).join(',')
}

/** Installs the guard with the categories that are off right now. Safe to call more than once. */
export function installNetworkGuard(blocked: NetworkCategory[]): void {
  setNetworkGuard((url) => isBlocked(url, blocked))
}

/** For a feature that is off: the sentence it shows, with a link back to the setting. */
export function blockedNoticeKey(category: NetworkCategory): string {
  return `privacy.network.blocked.${category}`
}
