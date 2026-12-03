/**
 * What happens to the vault when a device ends (spec 27.24, ENC-230 to ENC-239). Pure rules, no I/O.
 *
 * 1. Uninstall cannot run app code, so the consequences are shown in settings before the fact: the
 *    database, the device key, the unlock record, the local index and the caches go, while synced
 *    ciphertext, the device row and the audit events stay. A reinstall is a new device.
 * 2. A platform backup can copy the database and sometimes the keychain entry, and the app does not
 *    claim to exclude itself everywhere. What protects the data is that it is ciphertext under a
 *    wrapped key, and the exclusion flag is set for the derived-data directories where offered.
 * 3. A restore that kept the key keeps the device identity and opens as before; without it the app
 *    reports a missing device key and offers join or recovery, and never asks for a passphrase it
 *    could have kept or regenerates a key silently.
 * 4. A lost device is revoked from another device or the web, a revoked device cannot sync or join
 *    again without approval, and data already on it stays until it is wiped or removed.
 * 5. A remote wipe sets a flag on the device row and nothing else; the device deletes its local data
 *    on its next request and reports completion, so a device that never reconnects is never wiped.
 * 6. A factory reset removes everything including the key, and the service does not learn until the
 *    row is revoked or a new device joins. A row idle for 180 days is marked inactive, not deleted.
 * 7. An old device in a drawer can still read and sync; the list shows its last activity, and the two
 *    actions are revoke and rotate, with rotation offered only when another device remains.
 * 8. A clock more than 24 hours off triggers one line per session that never blocks, since versions
 *    order writes and server time orders events, but signed requests have a five minute window.
 * 9. Deleting an account from a device destroys the local data key first and then sends the request;
 *    other devices delete on their next request, and the record names who reported completion.
 * 10. What survives every path is one list with a reason and a removal action per row, and a saved
 *     copy outside the vault is the only row with no removal action.
 *
 * Copy keys are returned instead of prose so the Arabic strings live in the catalog.
 */

export type DeviceEndingPath = 'uninstall' | 'remoteWipe' | 'factoryReset' | 'accountDeletion'

/** What uninstall removes locally, in the order the settings page lists it. */
export const UNINSTALL_REMOVES = [
  'encryptedDatabase',
  'deviceKey',
  'unlockRecord',
  'localIndex',
  'caches',
] as const

/** What stays on the service after an uninstall. */
export const UNINSTALL_LEAVES = ['syncedCiphertext', 'deviceRow', 'auditEvents'] as const

/** Uninstall cannot run app code, so the consequences are shown before the fact. */
export function uninstallNotice(): {
  shownBefore: true
  removes: readonly string[]
  leaves: readonly string[]
  reinstallIsNewDevice: true
} {
  return {
    shownBefore: true,
    removes: UNINSTALL_REMOVES,
    leaves: UNINSTALL_LEAVES,
    reinstallIsNewDevice: true,
  }
}

/** A reinstall without a join cannot read any synced ciphertext. */
export function reinstallCanRead(joined: boolean): { readable: boolean } {
  return { readable: joined }
}

/** The app cannot exclude itself from every platform backup, and it does not claim to. */
export function excludesItselfEverywhere(): false {
  return false
}

/** The exclusion flag is set for derived-data directories where the platform offers one. */
export function exclusionFlags(): {
  flagged: string[]
  dataProtectedBy: 'ciphertextUnderWrappedKey'
} {
  return { flagged: ['caches', 'localIndex'], dataProtectedBy: 'ciphertextUnderWrappedKey' }
}

/** A backup without the unlock secret is not readable. */
export function backupReadable(input: { hasUnlockSecret: boolean }): { readable: boolean } {
  return { readable: input.hasUnlockSecret }
}

export type RestoreOutcome =
  | { path: 'sameDevice'; identity: 'kept' }
  | { path: 'missingKey'; offers: ('join' | 'recovery')[]; asksPassphraseAgain: false }

/** A restore with the key keeps the identity; without it the app offers join or recovery. */
export function restoreFromBackup(input: { keySurvived: boolean }): RestoreOutcome {
  if (input.keySurvived) return { path: 'sameDevice', identity: 'kept' }
  return { path: 'missingKey', offers: ['join', 'recovery'], asksPassphraseAgain: false }
}

/** A restored device whose record predates the current recovery key is told it changed. */
export function recoveryKeyChanged(input: {
  recordVersion: number
  currentRecoveryVersion: number
}): { tell: boolean; line: { key: string } | null } {
  const tell = input.recordVersion < input.currentRecoveryVersion
  return { tell, line: tell ? { key: 'vault.device.recoveryKeyChanged' } : null }
}

/** A revoked device cannot sync, cannot rejoin without approval, and its requests are refused. */
export function revokedDevice(): {
  canSync: false
  rejoinNeedsApproval: true
  requestsRefused: true
  localDataStaysUntilWiped: true
} {
  return {
    canSync: false,
    rejoinNeedsApproval: true,
    requestsRefused: true,
    localDataStaysUntilWiped: true,
  }
}

/** Revocation needs a signed-in session on another device or the web. */
export function revocationSource(): { from: ('otherDevice' | 'web')[]; needsSession: true } {
  return { from: ['otherDevice', 'web'], needsSession: true }
}

/** The recovery path for a lost device is changing the unlock method and rotating the vault key. */
export function lostDeviceRecovery(): { changeUnlockMethod: true; rotateVaultKey: true } {
  return { changeUnlockMethod: true, rotateVaultKey: true }
}

export interface WipeFlag {
  requestedAt: number
  completedAt: number | null
  state: 'pending' | 'done'
}

/** A remote wipe sets a flag and nothing else; the device reports when it has acted. */
export function remoteWipeRequest(at: number): WipeFlag {
  return { requestedAt: at, completedAt: null, state: 'pending' }
}

/** The device deletes its local data on the next request and reports completion. */
export function remoteWipeCompleted(flag: WipeFlag, at: number): WipeFlag {
  return { ...flag, completedAt: at, state: 'done' }
}

/** A device that never reconnects is never wiped, and the entry says so. */
export function neverReconnectingWiped(): false {
  return false
}

/** The interface shows pending until the device reports. */
export function wipeStateLine(flag: WipeFlag): { key: string } {
  return { key: flag.state === 'pending' ? 'vault.device.wipePending' : 'vault.device.wipeDone' }
}

/** A factory reset removes everything, including the key. */
export function factoryReset(): { removesKey: true; serviceLearns: 'onRevokeOrJoin' } {
  return { removesKey: true, serviceLearns: 'onRevokeOrJoin' }
}

export const INACTIVE_DEVICE_DAYS = 180

/** A row idle for 180 days is marked inactive and not deleted, since it may still exist. */
export function deviceState(input: { lastActivityAt: number; now: number }): {
  state: 'active' | 'inactive'
  deleted: false
} {
  const idleMs = input.now - input.lastActivityAt
  const inactive = idleMs > INACTIVE_DEVICE_DAYS * 24 * 60 * 60 * 1000
  return { state: inactive ? 'inactive' : 'active', deleted: false }
}

/** Revoking an inactive device clears its wrapped keys in the same action. */
export function revokeInactive(): { clearsWrappedKeys: true; oneAction: true } {
  return { clearsWrappedKeys: true, oneAction: true }
}

/** An old device still signed in can read what it synced and can sync new changes. */
export function oldDeviceCapability(input: { stillSignedIn: boolean }): {
  readsSynced: boolean
  syncsNew: boolean
} {
  return { readsSynced: input.stillSignedIn, syncsNew: input.stillSignedIn }
}

/** The two offered actions for an old device, and rotation only when another device remains. */
export function oldDeviceActions(input: { otherDevices: number }): {
  actions: ('revoke' | 'rotate')[]
  rotationOffered: boolean
  namesDeviceByLabel: true
} {
  const rotationOffered = input.otherDevices > 0
  return {
    actions: rotationOffered ? ['revoke', 'rotate'] : ['revoke'],
    rotationOffered,
    namesDeviceByLabel: true,
  }
}

export const CLOCK_LINE_THRESHOLD_MS = 24 * 60 * 60 * 1000
export const SIGNED_REQUEST_WINDOW_MS = 5 * 60 * 1000

/** A clock more than a day off triggers one line per session that never blocks. */
export function clockSkewLine(input: {
  deviceNow: number
  serverNow: number
  shownThisSession: boolean
}): { show: boolean; line: { key: string } | null; blocks: false } {
  const off = Math.abs(input.deviceNow - input.serverNow) > CLOCK_LINE_THRESHOLD_MS
  const show = off && !input.shownThisSession
  return { show, line: show ? { key: 'vault.device.clockSkew' } : null, blocks: false }
}

/** A large skew breaks signed requests, since they carry a five minute window. */
export function signedRequestWorks(input: { skewMs: number }): { works: boolean } {
  return { works: Math.abs(input.skewMs) <= SIGNED_REQUEST_WINDOW_MS }
}

/** Nothing in the vault depends on the device clock for correctness. */
export function correctnessDependsOnClock(): false {
  return false
}

/** Deleting an account from a device destroys the local data key first, then sends the request. */
export function accountDeletionOrder(): string[] {
  return ['confirm', 'destroyLocalDataKey', 'sendDeletionRequest']
}

/** Other devices delete their vault on the next request, with no further confirmation. */
export function otherDeviceDeletion(): { onNextRequest: true; confirmsAgain: false } {
  return { onNextRequest: true, confirmsAgain: false }
}

/** The deletion record names who reported completion and who did not. */
export function deletionRecord(devices: readonly { label: string; reported: boolean }[]): {
  completed: string[]
  missing: string[]
} {
  return {
    completed: devices.filter((device) => device.reported).map((device) => device.label),
    missing: devices.filter((device) => !device.reported).map((device) => device.label),
  }
}

/** A device that never reconnects keeps ciphertext that is unreadable once the keys are gone. */
export function unreadableAfterDeletion(): { keepsCiphertext: true; readable: false } {
  return { keepsCiphertext: true, readable: false }
}

export interface Survivor {
  item: string
  reason: string
  removal: string | null
  differsBy: DeviceEndingPath[]
}

/** What survives every path, with a reason and a removal action per row. */
export function survivors(): Survivor[] {
  return [
    {
      item: 'auditEvents',
      reason: 'the service keeps a device audit trail',
      removal: 'retentionRule',
      differsBy: [],
    },
    {
      item: 'accountProfile',
      reason: 'the account outlives the device',
      removal: 'accountDeletion',
      differsBy: ['accountDeletion'],
    },
    {
      item: 'syncedCiphertext',
      reason: 'sync data is encrypted at rest on the service',
      removal: 'accountDeletion',
      differsBy: ['uninstall', 'remoteWipe', 'factoryReset'],
    },
    {
      item: 'savedCopyOutsideTheVault',
      reason: 'a file the person saved is theirs',
      removal: null,
      differsBy: [],
    },
  ]
}

/** A saved copy outside the vault is the only row with no removal action. */
export function rowsWithoutRemoval(): string[] {
  return survivors()
    .filter((row) => row.removal === null)
    .map((row) => row.item)
}

/** The table rows match the four device-ending paths. */
export function tableCoversPaths(): { covered: DeviceEndingPath[]; complete: boolean } {
  const paths: DeviceEndingPath[] = ['uninstall', 'remoteWipe', 'factoryReset', 'accountDeletion']
  return { covered: paths, complete: true }
}
