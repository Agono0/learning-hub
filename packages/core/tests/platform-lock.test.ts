import { describe, expect, it } from 'vitest'
import {
  DEFAULT_IDLE_TIMEOUT_MINUTES,
  FALLBACK_BACKOFF_STEPS_MS,
  INPUT_LOCKOUT_MS,
  LOCKED_LINK_TTL_MS,
  LOCKED_SHARE_CAPACITY,
  LOCK_TIMING_OPTIONS_MS,
  MAX_FAILED_ATTEMPTS,
  applyEmergencyLockSignal,
  chooseFallback,
  devicePolicyLevel,
  drainLockedLinks,
  enqueueLockedShare,
  fallbackAllowed,
  fallbackBackoffMs,
  isRealInput,
  normalizeIdleTimeout,
  normalizeLockTiming,
  restoreLockState,
  shouldBlankOnRecording,
  shouldLockOnIdle,
  shouldShowModifiedDeviceNotice,
  shouldWarnCaptureGap,
  skipsLockOnReturn,
  syncDisabledClasses,
  syncRunsWhileLocked,
  unlockInputAllowed,
} from '../src/platform-lock'

describe('timing', () => {
  it('clamps the idle timeout to 1..60 minutes and defaults to 10 (PLAT-220 rule 2)', () => {
    expect(DEFAULT_IDLE_TIMEOUT_MINUTES).toBe(10)
    expect(normalizeIdleTimeout(undefined)).toBe(10)
    expect(normalizeIdleTimeout(Number.NaN)).toBe(10)
    expect(normalizeIdleTimeout(0)).toBe(1)
    expect(normalizeIdleTimeout(600)).toBe(60)
    expect(normalizeIdleTimeout(15.4)).toBe(15)
  })

  it('snaps background lock timing to immediately, 1 minute or 5 minutes (PLAT-746 rule 1)', () => {
    expect(LOCK_TIMING_OPTIONS_MS).toEqual([0, 60_000, 300_000])
    expect(normalizeLockTiming(undefined)).toBe(0)
    expect(normalizeLockTiming(-5)).toBe(0)
    expect(normalizeLockTiming(20_000)).toBe(0)
    expect(normalizeLockTiming(90_000)).toBe(60_000)
    expect(normalizeLockTiming(400_000)).toBe(300_000)
  })

  it('resets the idle timer on real input only (PLAT-220 rule 2)', () => {
    for (const real of ['key', 'pointer', 'touch', 'scroll'] as const) {
      expect(isRealInput(real)).toBe(true)
    }
    for (const background of ['sync', 'notification', 'media', 'timer'] as const) {
      expect(isRealInput(background)).toBe(false)
    }
  })

  it('locks after the idle timeout and never on clock weirdness (PLAT-220 rule 2)', () => {
    const t0 = 1_000_000
    expect(shouldLockOnIdle(t0, t0 + 9 * 60_000, 10)).toBe(false)
    expect(shouldLockOnIdle(t0, t0 + 10 * 60_000, 10)).toBe(true)
    expect(shouldLockOnIdle(t0, t0 - 1, 10)).toBe(false)
    expect(shouldLockOnIdle(Number.NaN, t0, 10)).toBe(false)
  })

  it('skips the lock within the grace period and never with immediate timing (PLAT-746 rule 2)', () => {
    const t0 = 1_000_000
    expect(skipsLockOnReturn(t0, t0 + 30_000, 60_000)).toBe(true)
    expect(skipsLockOnReturn(t0, t0 + 61_000, 60_000)).toBe(false)
    expect(skipsLockOnReturn(t0, t0 + 1, 0)).toBe(false)
    expect(skipsLockOnReturn(t0, t0 - 1, 60_000)).toBe(false)
  })

  it('treats system dialogs as staying inside the app (PLAT-746 rule 3)', () => {
    const t0 = 1_000_000
    expect(skipsLockOnReturn(t0, t0 + 600_000, 60_000, true)).toBe(true)
  })

  it('restores only a genuinely persisted locked state (PLAT-746 rule 4)', () => {
    expect(restoreLockState({ locked: true, lockedAt: 5 })).toBe(true)
    expect(restoreLockState({ locked: false, lockedAt: 5 })).toBe(false)
    expect(restoreLockState(null)).toBe(false)
    expect(restoreLockState({ locked: true, lockedAt: Number.NaN })).toBe(false)
  })
})

describe('attempts', () => {
  it('pauses unlock input for 30 seconds after 5 failures (PLAT-220 rule 4)', () => {
    const t0 = 1_000_000
    expect(unlockInputAllowed(MAX_FAILED_ATTEMPTS - 1, t0, t0)).toBe(true)
    expect(unlockInputAllowed(MAX_FAILED_ATTEMPTS, t0, t0 + INPUT_LOCKOUT_MS - 1)).toBe(false)
    expect(unlockInputAllowed(MAX_FAILED_ATTEMPTS, t0, t0 + INPUT_LOCKOUT_MS)).toBe(true)
    expect(unlockInputAllowed(MAX_FAILED_ATTEMPTS, null, t0)).toBe(false)
    expect(unlockInputAllowed(MAX_FAILED_ATTEMPTS, t0, t0 - 1)).toBe(false)
  })

  it('backs off fallback attempts with doubling delays and a cap (PLAT-747 rule 4)', () => {
    expect(fallbackBackoffMs(0)).toBe(0)
    expect(fallbackBackoffMs(1)).toBe(1_000)
    expect(fallbackBackoffMs(3)).toBe(4_000)
    expect(fallbackBackoffMs(99)).toBe(
      FALLBACK_BACKOFF_STEPS_MS[FALLBACK_BACKOFF_STEPS_MS.length - 1],
    )
    const t0 = 1_000_000
    expect(fallbackAllowed(0, null, t0)).toBe(true)
    expect(fallbackAllowed(2, t0, t0 + 1_999)).toBe(false)
    expect(fallbackAllowed(2, t0, t0 + 2_000)).toBe(true)
    expect(fallbackAllowed(2, null, t0)).toBe(false)
    expect(fallbackAllowed(2, t0, t0 - 1)).toBe(false)
  })

  it('falls back to the device credential only where the platform allows (PLAT-747 rule 1)', () => {
    expect(chooseFallback(true)).toBe('device-credential')
    expect(chooseFallback(false)).toBe('none')
  })
})

describe('queues', () => {
  it('expires queued links after 5 minutes and keeps order (PLAT-748 rule 2)', () => {
    const t0 = 1_000_000
    const queue = [
      { linkId: 'a', queuedAt: t0 - LOCKED_LINK_TTL_MS },
      { linkId: 'b', queuedAt: t0 - 1_000 },
      { linkId: 'c', queuedAt: t0 },
    ]
    const { pending, expired } = drainLockedLinks(queue, t0)
    expect(pending.map((l) => l.linkId)).toEqual(['b', 'c'])
    expect(expired.map((l) => l.linkId)).toEqual(['a'])
  })

  it('rejects the oldest share past capacity and flags the unlock notice (PLAT-749 rule 3)', () => {
    const queue = Array.from({ length: LOCKED_SHARE_CAPACITY }, (_, i) => ({
      shareId: `s${i}`,
      queuedAt: i,
    }))
    const under = enqueueLockedShare(queue.slice(0, -1), { shareId: 'new', queuedAt: 100 })
    expect(under.evicted).toBeNull()
    expect(under.queue).toHaveLength(LOCKED_SHARE_CAPACITY)
    const over = enqueueLockedShare(queue, { shareId: 'new', queuedAt: 100 })
    expect(over.queue).toHaveLength(LOCKED_SHARE_CAPACITY)
    expect(over.evicted?.shareId).toBe('s0')
    expect(over.evictionNoticeDue).toBe(true)
    expect(over.queue.at(-1)?.shareId).toBe('new')
  })
})

describe('policy', () => {
  it('maps detection to policy and never restricts on unknown (PLAT-223 rule 4, PLAT-751 rule 1)', () => {
    expect(devicePolicyLevel('unmodified')).toBe('allow')
    expect(devicePolicyLevel('unknown')).toBe('allow')
    expect(devicePolicyLevel('modified')).toBe('warn')
  })

  it('shows the modified-device notice once per version, not per launch (PLAT-751 rule 2)', () => {
    expect(shouldShowModifiedDeviceNotice('allow', null, '1.0')).toBe(false)
    expect(shouldShowModifiedDeviceNotice('warn', null, '1.0')).toBe(true)
    expect(shouldShowModifiedDeviceNotice('warn', '1.0', '1.0')).toBe(false)
    expect(shouldShowModifiedDeviceNotice('warn', '1.0', '1.1')).toBe(true)
  })

  it('disables only the sensitive sync classes at restrict level (PLAT-751 rule 3)', () => {
    expect(syncDisabledClasses('allow')).toEqual([])
    expect(syncDisabledClasses('warn')).toEqual([])
    expect(syncDisabledClasses('restrict')).toEqual(['vault', 'journal', 'recovery-codes'])
  })

  it('warns about capture gaps once per session, on sensitive screens only (PLAT-222, PLAT-750)', () => {
    const noProtection = {
      canBlockCapture: false,
      canHideThumbnail: false,
      canDetectRecording: false,
    }
    expect(shouldWarnCaptureGap({ sensitive: true }, noProtection, false)).toBe(true)
    expect(shouldWarnCaptureGap({ sensitive: true }, noProtection, true)).toBe(false)
    expect(shouldWarnCaptureGap({ sensitive: false }, noProtection, false)).toBe(false)
    expect(
      shouldWarnCaptureGap({ sensitive: true }, { ...noProtection, canBlockCapture: true }, false),
    ).toBe(false)
  })

  it('blanks sensitive content on detected recording only without block capability (PLAT-750 rule 4)', () => {
    const detecting = { canBlockCapture: false, canHideThumbnail: false, canDetectRecording: true }
    expect(shouldBlankOnRecording({ sensitive: true }, detecting, true)).toBe(true)
    expect(shouldBlankOnRecording({ sensitive: false }, detecting, true)).toBe(false)
    expect(shouldBlankOnRecording({ sensitive: true }, detecting, false)).toBe(false)
    expect(
      shouldBlankOnRecording({ sensitive: true }, { ...detecting, canBlockCapture: true }, true),
    ).toBe(false)
    expect(
      shouldBlankOnRecording(
        { sensitive: true },
        { ...detecting, canDetectRecording: false },
        true,
      ),
    ).toBe(false)
  })

  it('applies an emergency lock only from a paired device with a valid signal (PLAT-753)', () => {
    const valid = { fromPairedDevice: true, signatureValid: true, alreadyLocked: false }
    expect(applyEmergencyLockSignal(valid)).toBe('lock-and-log')
    expect(applyEmergencyLockSignal({ ...valid, fromPairedDevice: false })).toBe('ignore')
    expect(applyEmergencyLockSignal({ ...valid, signatureValid: false })).toBe('ignore')
    expect(applyEmergencyLockSignal({ ...valid, alreadyLocked: true })).toBe('ignore')
  })

  it('runs sync while locked unless the user pauses it (PLAT-752 rules 1 and 4)', () => {
    expect(syncRunsWhileLocked(false)).toBe(true)
    expect(syncRunsWhileLocked(true)).toBe(false)
  })
})
