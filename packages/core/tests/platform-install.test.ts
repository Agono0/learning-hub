import { describe, expect, it } from 'vitest'
import {
  FIRST_INTERACTION_TARGET_MS,
  SIZE_BUDGETS,
  SIZE_REGRESSION_FAIL_RATIO,
  channelDataRoot,
  channelsShareDataRoot,
  downgradeAction,
  firstLaunchPermissionAskAllowed,
  firstRunCarouselAllowed,
  installIntegrityVerdict,
  managedInstallSkipsFirstRun,
  partialInstallAction,
  reinstallAfterFullCleanup,
  signInSkippable,
  sizeRegressionFails,
  uninstallRemoves,
  uninstallSurveyAllowed,
  updaterOffersChannel,
} from '../src/platform-install'

describe('size budgets', () => {
  it('carries the proposed budgets (PLAT-340 rule 1)', () => {
    expect(SIZE_BUDGETS.mobileBundleBytes).toBe(50 * 1024 * 1024)
    expect(SIZE_BUDGETS.desktopInstallerBytes).toBe(120 * 1024 * 1024)
    expect(SIZE_BUDGETS.webShellCompressedBytes).toBe(2 * 1024 * 1024)
    expect(FIRST_INTERACTION_TARGET_MS).toBe(3_000)
  })

  it('fails CI on a regression over ten percent (PLAT-340 rule 2)', () => {
    expect(sizeRegressionFails(1000, 1100)).toBe(false)
    expect(sizeRegressionFails(1000, 1101)).toBe(true)
    expect(sizeRegressionFails(0, 5)).toBe(false)
    expect(SIZE_REGRESSION_FAIL_RATIO).toBe(0.1)
  })
})

describe('first run', () => {
  it('asks nothing at first launch and skips sign-in in one tap (PLAT-341)', () => {
    expect(firstLaunchPermissionAskAllowed()).toBe(false)
    expect(signInSkippable()).toBe(true)
    expect(firstRunCarouselAllowed()).toBe(false)
  })
})

describe('uninstall', () => {
  it('removes app artifacts but never user exports (PLAT-342 rules 1 and 2)', () => {
    for (const target of [
      'app-data',
      'caches',
      'registrations',
      'scheduled-tasks',
      'credentials',
    ] as const) {
      expect(uninstallRemoves(target)).toBe(true)
    }
    expect(uninstallRemoves('user-exports')).toBe(false)
  })

  it('opens no survey and reinstalls as first install (PLAT-342 rule 4, PLAT-860 rule 4)', () => {
    expect(uninstallSurveyAllowed()).toBe(false)
    expect(reinstallAfterFullCleanup()).toBe('first-install')
  })
})

describe('side-by-side channels', () => {
  it('isolates data roots and updaters per channel (PLAT-343 rules 1 and 4)', () => {
    expect(channelDataRoot('beta')).not.toBe(channelDataRoot('stable'))
    expect(channelsShareDataRoot()).toBe(false)
    expect(updaterOffersChannel('beta', 'stable')).toBe(false)
    expect(updaterOffersChannel('beta', 'beta')).toBe(true)
  })
})

describe('failures', () => {
  it('handles partial installs with resume, rollback or repair (PLAT-858)', () => {
    expect(partialInstallAction('interrupted')).toBe('rollback')
    expect(partialInstallAction('detected-on-launch')).toBe('repair-offer')
  })

  it('warns or blocks downgrades, never silently corrupting (PLAT-863)', () => {
    expect(downgradeAction(true)).toBe('warn-then-proceed')
    expect(downgradeAction(false)).toBe('block')
  })

  it('refuses tampered installs with a typed error (PLAT-865 rule 2)', () => {
    expect(installIntegrityVerdict(true)).toBe('run')
    expect(installIntegrityVerdict(false)).toBe('refuse-typed-error')
  })

  it('lets managed installs skip consumer first-run per policy (PLAT-864 rule 1)', () => {
    expect(managedInstallSkipsFirstRun(true)).toBe(true)
    expect(managedInstallSkipsFirstRun(false)).toBe(false)
  })
})
