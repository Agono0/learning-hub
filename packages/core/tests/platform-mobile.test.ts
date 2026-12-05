import { describe, expect, it } from 'vitest'
import {
  BACK_ORDER,
  HAPTIC_PATTERNS,
  WIDGET_KINDS,
  WIDGET_UPDATE_INTERVAL_MS,
  WATCHER_OBSERVES,
  backDuringFocusSession,
  broadStoragePermissionRequested,
  enumeratesShareTargets,
  exportOverwriteWithoutConfirm,
  extensionInitiatesDiscovery,
  foregroundServiceForSync,
  formFactorExclusiveFeatures,
  hapticsAvailable,
  hapticsShowErrors,
  iosDiscoveryRunsInBackground,
  iosHardLockClaimed,
  lockTaskAllowlistValid,
  lockdownFailureMode,
  midSessionPenalty,
  missingCounterpartUi,
  shareDuringFocusSession,
  shellTooOldSurface,
  sideload,
  sideloadSupported,
  staleWidgetDeepLink,
  stopLockTaskIdempotent,
  tier1Enabled,
  unqueryableStatus,
  watcherCollectsContent,
  widgetShowsContent,
} from '../src/platform-mobile'

describe('detection and haptics', () => {
  it('offers haptics only on phones and never errors (PLAT-002)', () => {
    expect(hapticsAvailable('android')).toBe(true)
    expect(hapticsAvailable('ios')).toBe(true)
    expect(hapticsAvailable('desktop')).toBe(false)
    expect(hapticsAvailable('web')).toBe(false)
    expect(HAPTIC_PATTERNS.heavy).toEqual([50])
    expect(HAPTIC_PATTERNS.breathe).toEqual([20, 100, 20, 100, 30])
    expect(hapticsShowErrors()).toBe(false)
  })

  it('resolves unqueryable statuses honestly (PLAT-003 rule 2)', () => {
    expect(unqueryableStatus('android')).toBe('manual')
    expect(unqueryableStatus('other')).toBe('unsupported')
  })
})

describe('max focus tiers and sideload', () => {
  it('gates tier 1 on confirmed provisioning (PLAT-004, PLAT-005)', () => {
    expect(tier1Enabled(true, true)).toBe(true)
    expect(tier1Enabled(true, false)).toBe(false)
    expect(lockTaskAllowlistValid(['com.a', 'dialer'], 'dialer')).toBe(true)
    expect(lockTaskAllowlistValid(['com.a'], 'dialer')).toBe(false)
    expect(stopLockTaskIdempotent()).toBe(true)
  })

  it('keeps the watcher content-free (PLAT-006 rule 5)', () => {
    expect(WATCHER_OBSERVES).toEqual(['package-names'])
    expect(watcherCollectsContent()).toBe(false)
  })

  it('never sideloads silently and stays android-only (PLAT-007, PLAT-024)', () => {
    expect(sideload(false, 's1')).toEqual({ consentRequired: true })
    expect(sideload(true, 's1')).toEqual({ committed: true, sessionId: 's1' })
    expect(sideloadSupported('android')).toBe(true)
    expect(sideloadSupported('ios')).toBe(false)
  })
})

describe('navigation, share and widgets', () => {
  it('orders back navigation and gates focus-session exits (PLAT-008)', () => {
    expect(BACK_ORDER[0]).toBe('dialog-or-sheet')
    expect(BACK_ORDER).toHaveLength(4)
    expect(backDuringFocusSession()).toBe('early-exit-gate')
  })

  it('queues shares during focus sessions without enumerating targets (PLAT-009)', () => {
    expect(shareDuringFocusSession()).toBe('queue-silently')
    expect(enumeratesShareTargets()).toBe(false)
  })

  it('keeps widgets content-free with throttled updates (PLAT-010)', () => {
    expect(WIDGET_KINDS).toHaveLength(3)
    expect(widgetShowsContent()).toBe(false)
    expect(WIDGET_UPDATE_INTERVAL_MS).toBe(1800000)
    expect(staleWidgetDeepLink()).toBe('app-root')
  })
})

describe('background honesty and ios rules', () => {
  it('holds no foreground service for sync and no broad storage (PLAT-011, PLAT-012)', () => {
    expect(foregroundServiceForSync()).toBe(false)
    expect(broadStoragePermissionRequested()).toBe(false)
    expect(exportOverwriteWithoutConfirm()).toBe(false)
  })

  it('stays honest about ios limits (PLAT-020, PLAT-023, PLAT-026)', () => {
    expect(missingCounterpartUi()).toBe('hidden')
    expect(iosHardLockClaimed()).toBe(false)
    expect(midSessionPenalty()).toBe(false)
    expect(iosDiscoveryRunsInBackground()).toBe(false)
    expect(shellTooOldSurface()).toBe('upgrade-notice')
    expect(extensionInitiatesDiscovery()).toBe(false)
    expect(formFactorExclusiveFeatures()).toBe(false)
    expect(lockdownFailureMode()).toBe('visible-explanation')
  })
})
