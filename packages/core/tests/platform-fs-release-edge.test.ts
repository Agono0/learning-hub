import { describe, expect, it } from 'vitest'
import {
  WATCHER_DEBOUNCE_MS,
  caseOnlyConflictResolves,
  defaultChangeRoute,
  exclusiveFileLocks,
  filenameWritableOnWindows,
  hydrationFailureSurface,
  importReadsPartialCopy,
  linkLoopHandling,
  massHydration,
  namesCollide,
  networkDriveVault,
  ownWriteEventsIgnored,
  selfAssignsDefault,
  storageNormalization,
  symlinkIdentity,
  syncedLinkArrivesAs,
  watcherOverflowAction,
} from '../src/platform-fs-edge'
import {
  CERT_EXPIRY_ALERT_DAYS,
  betaReportsChannel,
  certExpiryAlert,
  enterpriseChannel,
  metadataRejectionNeedsBuild,
  notarizationSkippable,
  noticesSource,
  renewalChangesIdentity,
  rotationRehearsal,
  sideloadBuildUnsigned,
  sideloadDiffersFromStore,
} from '../src/platform-release-edge'

describe('filesystem edge', () => {
  it('never self-assigns defaults and routes through the OS (PLAT-642)', () => {
    expect(selfAssignsDefault()).toBe(false)
    expect(defaultChangeRoute()).toBe('os-settings-deep-link')
  })

  it('debounces watchers and ignores own writes (PLAT-643)', () => {
    expect(WATCHER_DEBOUNCE_MS).toBe(250)
    expect(ownWriteEventsIgnored()).toBe(true)
    expect(watcherOverflowAction()).toBe('full-rescan')
  })

  it('resolves symlinks and syncs content not links (PLAT-644)', () => {
    expect(symlinkIdentity()).toBe('resolved-target')
    expect(linkLoopHandling()).toBe('canonicalize-and-stop')
    expect(syncedLinkArrivesAs()).toBe('content')
  })

  it('validates names per filesystem with NFC storage (PLAT-645)', () => {
    expect(storageNormalization()).toBe('nfc')
    expect(filenameWritableOnWindows('notes.md')).toBe(true)
    expect(filenameWritableOnWindows('CON')).toBe(false)
    expect(filenameWritableOnWindows('com1.txt')).toBe(false)
    expect(filenameWritableOnWindows('trailing.')).toBe(false)
  })

  it('collides case-insensitively with visible conflicts (PLAT-646)', () => {
    expect(namesCollide('Notes.md', 'notes.md')).toBe(true)
    expect(namesCollide('a.md', 'b.md')).toBe(false)
    expect(caseOnlyConflictResolves()).toBe('visible-conflict')
  })

  it('rejects network-drive vaults and partial-copy reads (PLAT-647, PLAT-648)', () => {
    expect(networkDriveVault()).toBe('unsupported-warn-and-relocate')
    expect(importReadsPartialCopy()).toBe(false)
    expect(massHydration()).toBe(false)
    expect(hydrationFailureSurface()).toBe('file-unavailable')
    expect(exclusiveFileLocks()).toBe(false)
  })
})

describe('release edge', () => {
  it('alerts on certificate expiry and keeps identity (PLAT-650)', () => {
    expect(CERT_EXPIRY_ALERT_DAYS).toEqual([90, 30, 7])
    expect(certExpiryAlert(100)).toBe(false)
    expect(certExpiryAlert(30)).toBe(true)
    expect(renewalChangesIdentity()).toBe(false)
  })

  it('blocks release on notarization failure (PLAT-651, PLAT-652)', () => {
    expect(notarizationSkippable()).toBe(false)
    expect(metadataRejectionNeedsBuild()).toBe(false)
  })

  it('signs sideload builds and rehearses rotation (PLAT-653, PLAT-654)', () => {
    expect(sideloadBuildUnsigned()).toBe(false)
    expect(sideloadDiffersFromStore()).toEqual(['update-channel'])
    expect(rotationRehearsal()).toBe('staging-channel-first')
  })

  it('manages beta, enterprise and notices honestly (PLAT-655..657)', () => {
    expect(betaReportsChannel()).toBe(true)
    expect(enterpriseChannel()).toBe('platform-sanctioned')
    expect(noticesSource()).toBe('dependency-manifest-per-release')
  })
})
