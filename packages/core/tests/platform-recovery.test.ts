import { describe, expect, it } from 'vitest'
import {
  DIAGNOSTICS_BUNDLE_MAX_BYTES,
  HANG_DIALOG_MS,
  HANG_LOG_MS,
  SAFE_MODE_TRIGGER,
  crashReportConsentRequired,
  crashedSyncPeerHandling,
  deepCorruptionRecovery,
  fightsNativeWatchdog,
  interruptedInstallOutcome,
  optOutPurgesQueuedReports,
  orphanedTempHandling,
  partialBundleIncludesManifest,
  partialSyncApplication,
  recoveryBufferWritePoint,
  reportContainsUsernames,
  restorationFailureFallback,
  restorationRetriggersSideEffects,
  safeModeDisabled,
  safeModeEditingWorks,
  safeModeTriggered,
  tornFilePossible,
  updaterCanBrick,
  vaultWriteStrategy,
} from '../src/platform-recovery'

describe('writes and corruption', () => {
  it('writes atomically and discards orphaned temps (PLAT-530)', () => {
    expect(vaultWriteStrategy()).toBe('write-temp-then-rename')
    expect(tornFilePossible()).toBe(false)
    expect(orphanedTempHandling()).toBe('discard-at-startup')
    expect(deepCorruptionRecovery()).toBe('peer-or-backup-with-consent')
  })
})

describe('safe mode and hangs', () => {
  it('triggers safe mode on repeated launch crashes (PLAT-531)', () => {
    expect(SAFE_MODE_TRIGGER).toEqual({ crashes: 3, windowMs: 60000 })
    expect(safeModeTriggered(2)).toBe(false)
    expect(safeModeTriggered(3)).toBe(true)
    expect(safeModeDisabled()).toEqual(['plugins', 'sync', 'indexing'])
    expect(safeModeEditingWorks()).toBe(true)
  })

  it('bounds the hang watchdog without fighting the OS (PLAT-532)', () => {
    expect(HANG_LOG_MS).toBe(10000)
    expect(HANG_DIALOG_MS).toBe(30000)
    expect(fightsNativeWatchdog()).toBe(false)
  })
})

describe('reports, sync and restoration', () => {
  it('keeps crash reports consented and clean (PLAT-533)', () => {
    expect(crashReportConsentRequired()).toBe(true)
    expect(reportContainsUsernames()).toBe(false)
    expect(optOutPurgesQueuedReports()).toBe(true)
  })

  it('closes crashed sync sessions by timeout without partial application (PLAT-534)', () => {
    expect(crashedSyncPeerHandling()).toBe('peer-timeout-close')
    expect(partialSyncApplication()).toBe(false)
  })

  it('rolls back interrupted installs and never bricks (PLAT-535)', () => {
    expect(interruptedInstallOutcome()).toBe('rollback')
    expect(updaterCanBrick()).toBe(false)
  })

  it('restores from every-change buffers without side effects (PLAT-536)', () => {
    expect(recoveryBufferWritePoint()).toBe('every-change')
    expect(restorationRetriggersSideEffects()).toBe(false)
    expect(restorationFailureFallback()).toBe('home-view')
  })

  it('caps diagnostics bundles with a partial manifest (PLAT-537)', () => {
    expect(DIAGNOSTICS_BUNDLE_MAX_BYTES).toBe(26214400)
    expect(partialBundleIncludesManifest()).toBe(true)
  })
})
