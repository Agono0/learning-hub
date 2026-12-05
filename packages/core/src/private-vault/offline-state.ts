/**
 * The vault with no service (ENC-430, ENC-435, ENC-437, ENC-439). Pure policy: what still
 * works, what the offline state says, how the app backs off during a long outage, what a
 * shared item shows, and the limits local first cannot promise. Nothing here blocks the
 * editor or deletes a cached item.
 */

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** ENC-435 rule 1: after fifteen minutes the retry cadence drops to once a minute. */
export const OFFLINE_BACKOFF_AFTER_MS = 15 * MINUTE
export const OFFLINE_RETRY_INTERVAL_MS = MINUTE

/** ENC-435 rule 2: after a day the state says the vault has not synced in a day. */
export const OFFLINE_DAY_MS = DAY

export interface OfflineFacts {
  /** The device clock, passed in; nothing here reads the wall clock. */
  now: number
  /** When the last successful sync finished, or null if this device never synced. */
  lastSyncAt: number | null
  /** When the current outage started, or null when online. */
  outageStartedAt: number | null
}

/** How long the current outage has run, zero when the device is online. */
export function outageMs(facts: OfflineFacts): number {
  return facts.outageStartedAt === null ? 0 : Math.max(0, facts.now - facts.outageStartedAt)
}

/** ENC-435 rule 1: the retry cadence backs off instead of draining the battery. */
export function retryIntervalMs(facts: OfflineFacts): number {
  return outageMs(facts) >= OFFLINE_BACKOFF_AFTER_MS ? OFFLINE_RETRY_INTERVAL_MS : 1_000
}

export interface OfflineState {
  template: 'privatevault.offline.state'
  lastSyncAt: number | null
}

/** ENC-430 rule 4: one offline state, with the last successful sync time. */
export function vaultOfflineState(facts: OfflineFacts): OfflineState | null {
  if (facts.outageStartedAt === null) return null
  return { template: 'privatevault.offline.state', lastSyncAt: facts.lastSyncAt }
}

/** The two offline notices: the ordinary state, and the day long one. */
export type OfflineNotice =
  OfflineState | { template: 'privatevault.offline.dayLong'; lastSyncAt: number | null }

/** ENC-435 rule 2: a day long outage says so, and still names the last sync time. */
export function dayLongOffline(facts: OfflineFacts): OfflineNotice | null {
  if (facts.outageStartedAt === null) return null
  return outageMs(facts) >= OFFLINE_DAY_MS
    ? { template: 'privatevault.offline.dayLong', lastSyncAt: facts.lastSyncAt }
    : null
}

/** ENC-430 rule 6: the offline state never blocks the item list or the editor. */
export function blocksEditor(): false {
  return false
}

/** ENC-430 rule 5: a remote only row says it needs a connection, and is not an error. */
export function remoteOnlyRow(
  remoteOnly: boolean,
): { needsConnection: boolean; error: false } | null {
  return remoteOnly ? { needsConnection: true, error: false } : null
}

/** ENC-430 rule 7 and ENC-439 rule 1: a first unlock needs the service, later ones do not. */
export function firstUnlockNeedsService(hasUnlockedOnThisDeviceBefore: boolean): boolean {
  return !hasUnlockedOnThisDeviceBefore
}

/** ENC-437 rule 1: every shared item carries its last synced time and a marker. */
export function sharedItemMarker(lastSyncedAt: number): {
  template: 'privatevault.offline.mayHaveChanged'
  lastSyncedAt: number
} {
  return { template: 'privatevault.offline.mayHaveChanged', lastSyncedAt }
}

/** ENC-437 rule 4: nothing is ever called up to date while offline. */
export function claimsUpToDateOffline(): false {
  return false
}

/** ENC-437 rule 6: an item blocked by a rotation during the outage says so. */
export function rotationBlockedRow(): { template: 'privatevault.offline.rotationPending' } {
  return { template: 'privatevault.offline.rotationPending' }
}

/** ENC-437 rule 7: the app never asks the person to stop editing during an outage. */
export function advisesStopEditing(): false {
  return false
}

/** ENC-435 rule 4: no cached item is deleted to make an outage less visible. */
export function deletesCachedItemsDuringOutage(): false {
  return false
}

/** ENC-435 rule 7: the debug log records the outage window, and nothing else. */
export function outageLogFields(): readonly ['outageStartedAt', 'outageEndedAt'] {
  return ['outageStartedAt', 'outageEndedAt']
}

export type OfflineLimit =
  | 'first-unlock-needs-service'
  | 'remote-only-unreadable'
  | 'new-share-needs-service'
  | 'revoked-device-learns-at-resume'
  | 'conflict-still-needs-a-person'
  | 'protection-not-lowered'
  | 'no-recovery-time-promised'

/** ENC-439: the seven limits the offline state help states. */
export const OFFLINE_LIMITS: readonly OfflineLimit[] = [
  'first-unlock-needs-service',
  'remote-only-unreadable',
  'new-share-needs-service',
  'revoked-device-learns-at-resume',
  'conflict-still-needs-a-person',
  'protection-not-lowered',
  'no-recovery-time-promised',
]

/** ENC-439 rule 6: an outage never lowers encryption or a cache rule. */
export function lowersProtection(): false {
  return false
}

/** ENC-439 rule 7: the product never states a recovery time it does not control. */
export function promisesRecoveryTime(): false {
  return false
}
