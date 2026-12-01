import { describe, expect, it } from 'vitest'

import {
  CLOCK_LINE_THRESHOLD_MS,
  INACTIVE_DEVICE_DAYS,
  SIGNED_REQUEST_WINDOW_MS,
  UNINSTALL_LEAVES,
  UNINSTALL_REMOVES,
  accountDeletionOrder,
  backupReadable,
  clockSkewLine,
  correctnessDependsOnClock,
  deletionRecord,
  deviceState,
  exclusionFlags,
  excludesItselfEverywhere,
  factoryReset,
  lostDeviceRecovery,
  neverReconnectingWiped,
  oldDeviceActions,
  oldDeviceCapability,
  otherDeviceDeletion,
  recoveryKeyChanged,
  reinstallCanRead,
  remoteWipeCompleted,
  remoteWipeRequest,
  restoreFromBackup,
  revocationSource,
  revokedDevice,
  revokeInactive,
  rowsWithoutRemoval,
  signedRequestWorks,
  survivors,
  tableCoversPaths,
  uninstallNotice,
  unreadableAfterDeletion,
  wipeStateLine,
} from '../src/private-vault/device-lifecycle'

describe('uninstalling the app', () => {
  it('states the consequences before the fact', () => {
    const notice = uninstallNotice()
    expect(notice.shownBefore).toBe(true)
    expect(notice.removes).toEqual([...UNINSTALL_REMOVES])
    expect(notice.leaves).toEqual([...UNINSTALL_LEAVES])
    expect(notice.reinstallIsNewDevice).toBe(true)
  })

  it('removes five things locally and leaves three on the service', () => {
    expect(UNINSTALL_REMOVES).toHaveLength(5)
    expect(UNINSTALL_LEAVES).toHaveLength(3)
    expect(UNINSTALL_REMOVES).toContain('deviceKey')
    expect(UNINSTALL_LEAVES).toContain('deviceRow')
  })

  it('cannot read synced ciphertext after a reinstall without a join', () => {
    expect(reinstallCanRead(false)).toEqual({ readable: false })
    expect(reinstallCanRead(true)).toEqual({ readable: true })
  })
})

describe('operating system backups', () => {
  it('does not claim to exclude itself everywhere and protects by ciphertext', () => {
    expect(excludesItselfEverywhere()).toBe(false)
    expect(exclusionFlags()).toEqual({
      flagged: ['caches', 'localIndex'],
      dataProtectedBy: 'ciphertextUnderWrappedKey',
    })
  })

  it('is unreadable without the unlock secret', () => {
    expect(backupReadable({ hasUnlockSecret: false })).toEqual({ readable: false })
    expect(backupReadable({ hasUnlockSecret: true })).toEqual({ readable: true })
  })
})

describe('restoring from an operating system backup', () => {
  it('keeps the identity when the key survived', () => {
    expect(restoreFromBackup({ keySurvived: true })).toEqual({
      path: 'sameDevice',
      identity: 'kept',
    })
  })

  it('offers join or recovery when the key did not survive, and asks for nothing it could keep', () => {
    expect(restoreFromBackup({ keySurvived: false })).toEqual({
      path: 'missingKey',
      offers: ['join', 'recovery'],
      asksPassphraseAgain: false,
    })
  })

  it('tells a restored device when the recovery key has changed', () => {
    expect(recoveryKeyChanged({ recordVersion: 1, currentRecoveryVersion: 2 })).toEqual({
      tell: true,
      line: { key: 'vault.device.recoveryKeyChanged' },
    })
    expect(recoveryKeyChanged({ recordVersion: 2, currentRecoveryVersion: 2 })).toEqual({
      tell: false,
      line: null,
    })
  })
})

describe('a device that is lost but not wiped', () => {
  it('cannot sync or rejoin, and its local data stays until wiped', () => {
    expect(revokedDevice()).toEqual({
      canSync: false,
      rejoinNeedsApproval: true,
      requestsRefused: true,
      localDataStaysUntilWiped: true,
    })
  })

  it('is revoked from another device or the web with a session', () => {
    expect(revocationSource()).toEqual({ from: ['otherDevice', 'web'], needsSession: true })
  })

  it('is recovered by changing the unlock method and rotating the key', () => {
    expect(lostDeviceRecovery()).toEqual({ changeUnlockMethod: true, rotateVaultKey: true })
  })
})

describe('a remote wipe request', () => {
  it('starts pending and completes only when the device reports', () => {
    const requested = remoteWipeRequest(1_000)
    expect(requested).toEqual({ requestedAt: 1_000, completedAt: null, state: 'pending' })
    expect(wipeStateLine(requested)).toEqual({ key: 'vault.device.wipePending' })
    const done = remoteWipeCompleted(requested, 2_000)
    expect(done).toEqual({ requestedAt: 1_000, completedAt: 2_000, state: 'done' })
    expect(wipeStateLine(done)).toEqual({ key: 'vault.device.wipeDone' })
  })

  it('never wipes a device that never reconnects', () => {
    expect(neverReconnectingWiped()).toBe(false)
  })
})

describe('a factory reset', () => {
  it('removes everything including the key, and the service learns late', () => {
    expect(factoryReset()).toEqual({ removesKey: true, serviceLearns: 'onRevokeOrJoin' })
  })

  it('marks a row idle for 180 days inactive without deleting it', () => {
    expect(INACTIVE_DEVICE_DAYS).toBe(180)
    const day = 24 * 60 * 60 * 1000
    expect(deviceState({ lastActivityAt: 0, now: 179 * day })).toEqual({
      state: 'active',
      deleted: false,
    })
    expect(deviceState({ lastActivityAt: 0, now: 181 * day })).toEqual({
      state: 'inactive',
      deleted: false,
    })
  })

  it('clears the wrapped keys when an inactive device is revoked', () => {
    expect(revokeInactive()).toEqual({ clearsWrappedKeys: true, oneAction: true })
  })
})

describe('the old device in a drawer', () => {
  it('can still read what it synced and sync new changes', () => {
    expect(oldDeviceCapability({ stillSignedIn: true })).toEqual({
      readsSynced: true,
      syncsNew: true,
    })
    expect(oldDeviceCapability({ stillSignedIn: false })).toEqual({
      readsSynced: false,
      syncsNew: false,
    })
  })

  it('offers revoke and rotate, and hides rotation when only one device remains', () => {
    expect(oldDeviceActions({ otherDevices: 1 })).toEqual({
      actions: ['revoke', 'rotate'],
      rotationOffered: true,
      namesDeviceByLabel: true,
    })
    expect(oldDeviceActions({ otherDevices: 0 })).toEqual({
      actions: ['revoke'],
      rotationOffered: false,
      namesDeviceByLabel: true,
    })
  })
})

describe('a device whose clock is wrong', () => {
  it('shows one line per session past a day and never blocks', () => {
    expect(CLOCK_LINE_THRESHOLD_MS).toBe(24 * 60 * 60 * 1000)
    const off = clockSkewLine({
      deviceNow: 2 * CLOCK_LINE_THRESHOLD_MS,
      serverNow: 0,
      shownThisSession: false,
    })
    expect(off).toEqual({ show: true, line: { key: 'vault.device.clockSkew' }, blocks: false })
    expect(
      clockSkewLine({
        deviceNow: 2 * CLOCK_LINE_THRESHOLD_MS,
        serverNow: 0,
        shownThisSession: true,
      }).show,
    ).toBe(false)
    expect(clockSkewLine({ deviceNow: 60_000, serverNow: 0, shownThisSession: false }).show).toBe(
      false,
    )
  })

  it('breaks signed requests outside the five minute window', () => {
    expect(SIGNED_REQUEST_WINDOW_MS).toBe(5 * 60 * 1000)
    expect(signedRequestWorks({ skewMs: 60_000 })).toEqual({ works: true })
    expect(signedRequestWorks({ skewMs: -10 * 60 * 1000 })).toEqual({ works: false })
  })

  it('keeps correctness off the device clock', () => {
    expect(correctnessDependsOnClock()).toBe(false)
  })
})

describe('deleting the account from a device', () => {
  it('destroys the local key before sending the request', () => {
    expect(accountDeletionOrder()).toEqual([
      'confirm',
      'destroyLocalDataKey',
      'sendDeletionRequest',
    ])
  })

  it('has other devices delete on their next request without confirming again', () => {
    expect(otherDeviceDeletion()).toEqual({ onNextRequest: true, confirmsAgain: false })
  })

  it('names who reported completion and who did not', () => {
    expect(
      deletionRecord([
        { label: 'Pixel', reported: true },
        { label: 'Old laptop', reported: false },
      ]),
    ).toEqual({ completed: ['Pixel'], missing: ['Old laptop'] })
  })

  it('leaves ciphertext on a device that never reconnects, unreadable', () => {
    expect(unreadableAfterDeletion()).toEqual({ keepsCiphertext: true, readable: false })
  })
})

describe('what survives every path', () => {
  it('lists four rows with a reason and a removal action', () => {
    const rows = survivors()
    expect(rows.map((row) => row.item)).toEqual([
      'auditEvents',
      'accountProfile',
      'syncedCiphertext',
      'savedCopyOutsideTheVault',
    ])
    expect(rows.every((row) => row.reason.length > 0)).toBe(true)
  })

  it('has exactly one row with no removal action', () => {
    expect(rowsWithoutRemoval()).toEqual(['savedCopyOutsideTheVault'])
  })

  it('covers the four device-ending paths', () => {
    expect(tableCoversPaths()).toEqual({
      covered: ['uninstall', 'remoteWipe', 'factoryReset', 'accountDeletion'],
      complete: true,
    })
  })
})
