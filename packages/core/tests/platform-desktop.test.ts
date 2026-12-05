import { describe, expect, it } from 'vitest'
import {
  LOCK_WINDOW_LABEL_PREFIX,
  LOOPBACK_MAX_CONNECTIONS,
  LOOPBACK_MAX_HEAD_BYTES,
  LOOPBACK_PORT,
  closeBehavior,
  deepLinkPayloadExecuted,
  desktopHardLockClaimed,
  globalHotkeyInExclusiveFullscreen,
  hardeningEnabledSilently,
  hardeningRegistryScope,
  hardeningRestoreGuarantee,
  idleReadFailure,
  idleTimeSilentlyAbsorbed,
  linuxIdleGate,
  lockReleaseRunsOnErrorPaths,
  loopbackBindsTo,
  macOsSigningRequired,
  pairingTokenSyncs,
  quitAlwaysQuits,
  shortcutConflictHandling,
  tokenComparison,
  uninstallKeepsUserDataByDefault,
  unknownDeepLinkRoute,
  unsignedUpdateFallback,
  updatePathsCoordinate,
  windowStateSyncs,
  windowsInstallMode,
} from '../src/platform-desktop'

describe('install and update', () => {
  it('installs per-user and keeps data on uninstall (PLAT-040)', () => {
    expect(windowsInstallMode()).toBe('current-user')
    expect(uninstallKeepsUserDataByDefault()).toBe(true)
  })

  it('refuses unsigned updates and coordinates the two update paths (PLAT-041)', () => {
    expect(unsignedUpdateFallback()).toBe(false)
    expect(updatePathsCoordinate()).toBe(true)
  })
})

describe('window state and idle', () => {
  it('keeps window state device-local (PLAT-042 rule 4)', () => {
    expect(windowStateSyncs()).toBe(false)
  })

  it('fails idle reads honestly and never absorbs dead time (PLAT-043)', () => {
    expect(idleReadFailure()).toEqual({ available: false, idleMs: 0 })
    expect(idleTimeSilentlyAbsorbed()).toBe(false)
  })
})

describe('max focus windows and hardening', () => {
  it('labels lock windows and always releases them (PLAT-044)', () => {
    expect(LOCK_WINDOW_LABEL_PREFIX).toBe('max-focus-lock')
    expect(lockReleaseRunsOnErrorPaths()).toBe(true)
  })

  it('scopes hardening to HKCU with structural restore (PLAT-046)', () => {
    expect(hardeningRegistryScope()).toBe('hkcu')
    expect(hardeningEnabledSilently()).toBe(false)
    expect(hardeningRestoreGuarantee()).toBe('structural-drop')
  })
})

describe('loopback and links', () => {
  it('binds loopback only with constant-time tokens and bounds (PLAT-047)', () => {
    expect(LOOPBACK_PORT).toBe(47615)
    expect(LOOPBACK_MAX_HEAD_BYTES).toBe(8192)
    expect(LOOPBACK_MAX_CONNECTIONS).toBe(16)
    expect(loopbackBindsTo()).toBe('loopback-only')
    expect(tokenComparison()).toBe('constant-time')
    expect(pairingTokenSyncs()).toBe(false)
  })

  it('lands unknown deep links on home and never executes payloads (PLAT-048)', () => {
    expect(unknownDeepLinkRoute()).toBe('home-no-error')
    expect(deepLinkPayloadExecuted()).toBe(false)
  })

  it('respects exclusive fullscreen and reports shortcut conflicts (PLAT-049)', () => {
    expect(globalHotkeyInExclusiveFullscreen()).toBe(false)
    expect(shortcutConflictHandling()).toBe('report')
  })
})

describe('macos and linux', () => {
  it('defaults to unsigned macOS distribution with documented steps (PLAT-060 rule 3)', () => {
    expect(macOsSigningRequired()).toBe(false)
  })

  it('hides on close during sessions but always quits on Quit (PLAT-061 rule 4)', () => {
    expect(closeBehavior(true)).toBe('hide-window')
    expect(closeBehavior(false)).toBe('quit')
    expect(quitAlwaysQuits()).toBe(true)
  })

  it('stays honest about enforcement and hides the linux idle gate (PLAT-063, PLAT-064)', () => {
    expect(desktopHardLockClaimed()).toBe(false)
    expect(linuxIdleGate()).toBe('hidden')
  })
})
