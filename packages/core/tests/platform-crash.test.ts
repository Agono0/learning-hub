import { describe, expect, it } from 'vitest'
import {
  BACKGROUND_FAILURE_NOTICE_THRESHOLD,
  BOUNDARY_ACTIONS,
  CRASH_LOOP,
  CRASH_REPORT_FIELDS,
  FAILURE_CAUSE_CLASSES,
  NATIVE_CRASH_RELAUNCH_WINDOW_MS,
  backgroundFailureNotice,
  boundaryBlanksApp,
  boundaryLogContent,
  crashLoopDetected,
  crashUploadsAutomatically,
  nativeCrashAction,
  relaunchPreservesLockState,
  remoteCrashOptIn,
  repeatedBoundaryFailure,
  restoreClaimsUnsavedState,
  safeModeDisables,
} from '../src/platform-crash'

describe('crash capture', () => {
  it('stays local and strips user content (PLAT-300)', () => {
    expect(crashUploadsAutomatically()).toBe(false)
    expect(remoteCrashOptIn()).toBe('per-device-with-preview')
    expect(CRASH_REPORT_FIELDS).toEqual([
      'stack-frames',
      'device-class',
      'os-version',
      'app-version',
    ])
  })

  it('detects crash loops and offers safe mode (PLAT-300 rule 4)', () => {
    expect(CRASH_LOOP).toEqual({ crashes: 3, windowMs: 300000 })
    expect(crashLoopDetected(2)).toBe(false)
    expect(crashLoopDetected(3)).toBe(true)
    expect(safeModeDisables()).toEqual(['sync', 'discovery'])
  })
})

describe('error boundaries', () => {
  it('never blanks the app and logs component names only (PLAT-301)', () => {
    expect(boundaryBlanksApp()).toBe(false)
    expect(BOUNDARY_ACTIONS).toEqual(['retry', 'report-via-diagnostics'])
    expect(boundaryLogContent()).toBe('component-name-only')
    expect(repeatedBoundaryFailure()).toBe('disable-surface-with-notice')
  })
})

describe('native crashes and background failures', () => {
  it('relaunches once, then stays closed with the report (PLAT-302)', () => {
    expect(NATIVE_CRASH_RELAUNCH_WINDOW_MS).toBe(300000)
    expect(nativeCrashAction(1)).toBe('relaunch-once')
    expect(nativeCrashAction(2)).toBe('stay-closed-show-report')
    expect(restoreClaimsUnsavedState()).toBe(false)
    expect(relaunchPreservesLockState()).toBe(true)
  })

  it('notices only after repeated background failures with cause classes (PLAT-303)', () => {
    expect(BACKGROUND_FAILURE_NOTICE_THRESHOLD).toBe(3)
    expect(backgroundFailureNotice(2)).toBe(false)
    expect(backgroundFailureNotice(3)).toBe(true)
    expect(FAILURE_CAUSE_CLASSES).toEqual(['network', 'battery-restrictions', 'account'])
  })
})
