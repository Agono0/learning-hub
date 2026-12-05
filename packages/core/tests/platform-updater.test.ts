import { describe, expect, it } from 'vitest'
import {
  FAILURE_PAUSE_THRESHOLD,
  SECURITY_DEFERRAL_WINDOW_DAYS,
  UPDATE_CHANNELS,
  UPDATE_CHECK_INTERVAL_MS,
  UPDATE_FAILURES,
  autoRetryPaused,
  backgroundDownloadAllowed,
  bootReconcile,
  canApplyUpdate,
  corruptDownloadAction,
  deferralAllowed,
  deltaOutcome,
  downloadAllowedDuringSession,
  failureLosesUserData,
  forcedInstallPoint,
  forcedUpdateAllowed,
  offlineCheckOutcome,
  offlineDowngradeAllowed,
  otherSlot,
  queuedApplyNeedsSecondDownload,
  readyNotificationAllowed,
  selectApkVariant,
  signatureRetryAllowed,
  signingKeyAccepted,
  updateHashAlgorithm,
  verificationOutcome,
} from '../src/platform-updater'

describe('channels and verification', () => {
  it('verifies signature and hashes before applying (PLAT-120, PLAT-121)', () => {
    expect(UPDATE_CHANNELS).toEqual(['stable', 'nightly'])
    expect(updateHashAlgorithm()).toBe('sha256')
    expect(verificationOutcome(true, true)).toBe('apply')
    expect(verificationOutcome(false, true)).toBe('abort-keep-current')
    expect(verificationOutcome(true, false)).toBe('abort-keep-current')
    expect(signatureRetryAllowed()).toBe(false)
  })

  it('pins signing keys (PLAT-593 rule 3)', () => {
    expect(signingKeyAccepted('key-1', ['key-1', 'key-2'])).toBe(true)
    expect(signingKeyAccepted('rogue', ['key-1'])).toBe(false)
  })
})

describe('slots and sessions', () => {
  it('updates into the inactive slot and rolls back unconfirmed boots (PLAT-122)', () => {
    expect(otherSlot('a')).toBe('b')
    expect(otherSlot('b')).toBe('a')
    expect(bootReconcile('b', 'a', true)).toBe('b')
    expect(bootReconcile('b', 'a', false)).toBe('a')
  })

  it('never applies mid-session but keeps downloading (PLAT-124)', () => {
    expect(canApplyUpdate(true)).toBe(false)
    expect(canApplyUpdate(false)).toBe(true)
    expect(downloadAllowedDuringSession()).toBe(true)
    expect(queuedApplyNeedsSecondDownload()).toBe(false)
  })
})

describe('install and notifications', () => {
  it('selects the device ABI or names the failure (PLAT-125 rule 2)', () => {
    expect(selectApkVariant('arm64-v8a', ['arm64-v8a', 'armeabi-v7a'])).toEqual({
      kind: 'variant',
      abi: 'arm64-v8a',
    })
    expect(selectApkVariant('x86_64', ['arm64-v8a']).kind).toBe('named-failure')
    expect(UPDATE_CHECK_INTERVAL_MS).toBe(86400000)
  })

  it('notifies at most once per version (PLAT-126 rule 2)', () => {
    expect(readyNotificationAllowed('1.2.0', '1.1.0')).toBe(true)
    expect(readyNotificationAllowed('1.2.0', '1.2.0')).toBe(false)
  })
})

describe('failure states and edge cases', () => {
  it('names every failure and pauses auto-retry after three (PLAT-128)', () => {
    expect(UPDATE_FAILURES).toContain('signature-invalid')
    expect(UPDATE_FAILURES).toContain('boot-unconfirmed-rolled-back')
    expect(UPDATE_FAILURES).toHaveLength(7)
    expect(FAILURE_PAUSE_THRESHOLD).toBe(3)
    expect(autoRetryPaused(2)).toBe(false)
    expect(autoRetryPaused(3)).toBe(true)
    expect(failureLosesUserData()).toBe(false)
  })

  it('refetches a corrupted download once, then errors (PLAT-586)', () => {
    expect(corruptDownloadAction(0)).toBe('refetch')
    expect(corruptDownloadAction(1)).toBe('error')
    expect(backgroundDownloadAllowed(true)).toBe(false)
    expect(backgroundDownloadAllowed(false)).toBe(true)
  })

  it('bounds deferral for security updates and honors enterprise policy (PLAT-588)', () => {
    expect(SECURITY_DEFERRAL_WINDOW_DAYS).toBe(7)
    expect(deferralAllowed('regular', 30, false)).toBe(true)
    expect(deferralAllowed('security', 6, false)).toBe(true)
    expect(deferralAllowed('security', 7, false)).toBe(false)
    expect(deferralAllowed('regular', 0, true)).toBe(false)
  })

  it('fails offline checks silently and never downgrades offline (PLAT-589)', () => {
    expect(offlineCheckOutcome()).toBe('fail-silently')
    expect(offlineDowngradeAllowed()).toBe(false)
  })

  it('falls back from a failed delta to the full download (PLAT-590 rule 1)', () => {
    expect(deltaOutcome(true)).toBe('applied')
    expect(deltaOutcome(false)).toBe('full-download-fallback')
  })

  it('forces only critical security updates at a safe point (PLAT-592)', () => {
    expect(forcedUpdateAllowed('critical-security')).toBe(true)
    expect(forcedUpdateAllowed('regular')).toBe(false)
    expect(forcedInstallPoint()).toBe('safe-point')
  })
})
