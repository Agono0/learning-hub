/** Shared devices and kiosk sessions (spec 27.14 and 27.89, ENC-130 to ENC-139, ENC-880 to ENC-889). */
import { describe, expect, it } from 'vitest'
import {
  CLEARED_ON_END,
  FOCUS_LOSS_LOCK_MS,
  LEFT_ON_DEVICE,
  SHARED_HIDDEN_LOCK_MS,
  SHARED_IDLE_MS,
  SHARED_LIMITS,
  accountSwitchDecision,
  bumpGeneration,
  canApproveAsDevice,
  canLeaveModeMidSession,
  clearedOnEnd,
  deviceRowLabel,
  endsSharedSession,
  isStaleResult,
  leftOnDevice,
  lockReasonFor,
  recoveryWarning,
  sharedLimits,
  sharedSettings,
  signInPrefill,
} from '../src/private-vault/shared-device'

const shared = sharedSettings({ chosen: true })
const normal = sharedSettings()

describe('the setting (ENC-130, ENC-880)', () => {
  it('is off by default and leaves the normal behaviour alone', () => {
    expect(normal.enabled).toBe(false)
    expect(normal.forced).toBe(false)
    expect(normal.idleMs).toBe(Number.POSITIVE_INFINITY)
    expect(normal.copyAllowed).toBe(true)
    expect(normal.quickView).toBe(true)
    expect(normal.exportAllowed).toBe(true)
    expect(normal.maskOnFocusLoss).toBe(false)
  })

  it('shortens the lifetime to five minutes of no input when on', () => {
    expect(shared.enabled).toBe(true)
    expect(shared.idleMs).toBe(SHARED_IDLE_MS)
    expect(SHARED_IDLE_MS).toBe(5 * 60 * 1000)
    expect(shared.idleMs).toBeLessThan(normal.idleMs)
  })

  it('turns off remembering the device, copying, quick view and export', () => {
    expect(shared.rememberDevice).toBe(false)
    expect(shared.copyAllowed).toBe(false)
    expect(shared.quickView).toBe(false)
    expect(shared.exportAllowed).toBe(false)
    expect(shared.maskOnFocusLoss).toBe(true)
  })

  it('can be forced by a policy, and then cannot be left mid-session', () => {
    const forced = sharedSettings({ forcedByPolicy: true })
    expect(forced.enabled).toBe(true)
    expect(forced.forced).toBe(true)
    expect(canLeaveModeMidSession()).toBe(false)
  })
})

describe('what ends the session (ENC-130 rule 4, ENC-135)', () => {
  it('ends on sign out, tab close, reload, idle and screen lock', () => {
    for (const reason of ['sign_out', 'tab_close', 'reload', 'idle', 'screen_lock'] as const) {
      expect(endsSharedSession(reason)).toBe(true)
    }
  })
})

describe('what locks the vault (ENC-134, ENC-882)', () => {
  it('never locks on its own when the setting is off', () => {
    expect(lockReasonFor({ idleMs: 10 * 60 * 1000, hiddenMs: 10 * 60 * 1000 }, normal)).toBeNull()
  })

  it('locks at five minutes idle and not a moment before', () => {
    expect(lockReasonFor({ idleMs: SHARED_IDLE_MS - 1 }, shared)).toBeNull()
    expect(lockReasonFor({ idleMs: SHARED_IDLE_MS }, shared)).toBe('idle')
  })

  it('locks a hidden tab after thirty seconds, sooner than idle', () => {
    expect(lockReasonFor({ idleMs: 1000, hiddenMs: SHARED_HIDDEN_LOCK_MS - 1 }, shared)).toBeNull()
    expect(lockReasonFor({ idleMs: 1000, hiddenMs: SHARED_HIDDEN_LOCK_MS }, shared)).toBe('hidden')
    expect(SHARED_HIDDEN_LOCK_MS).toBe(30 * 1000)
  })

  it('locks after a focus loss of a minute and not after a quick switch', () => {
    expect(lockReasonFor({ idleMs: 1000, focusLostMs: FOCUS_LOSS_LOCK_MS - 1 }, shared)).toBeNull()
    expect(lockReasonFor({ idleMs: 1000, focusLostMs: FOCUS_LOSS_LOCK_MS }, shared)).toBe(
      'focus_lost',
    )
  })
})

describe('memory hygiene on lock (ENC-132)', () => {
  it('discards a decryption that resolves after the lock', () => {
    const before = 4
    const after = bumpGeneration(before)
    expect(after).toBe(before + 1)
    expect(isStaleResult(before, after)).toBe(true)
    expect(isStaleResult(after, after)).toBe(false)
  })
})

describe('what remains after a session (ENC-136)', () => {
  it('names what the app clears and what it cannot', () => {
    expect(clearedOnEnd()).toEqual([...CLEARED_ON_END])
    expect(leftOnDevice()).toEqual([...LEFT_ON_DEVICE])
    expect(clearedOnEnd()).toContain('unlock_record')
    expect(clearedOnEnd()).toContain('decrypted_cache')
    expect(leftOnDevice()).toContain('browser_history')
    const overlap = clearedOnEnd().filter((x) => leftOnDevice().includes(x))
    expect(overlap).toEqual([])
  })
})

describe('two accounts and handover (ENC-137, ENC-138, ENC-883)', () => {
  it('holds one unlocked account at a time', () => {
    expect(accountSwitchDecision(null, 'acc_b')).toBe('same_account')
    expect(accountSwitchDecision('acc_a', 'acc_a')).toBe('same_account')
    expect(accountSwitchDecision('acc_a', 'acc_b')).toBe('lock_first')
  })

  it('never pre-fills the sign-in field on a shared device', () => {
    expect(signInPrefill(true, 'ahmed@example.com')).toBeNull()
    expect(signInPrefill(false, 'ahmed@example.com')).toBe('ahmed@example.com')
  })
})

describe('the device list (ENC-139, ENC-886)', () => {
  it('shows a shared chip and never an address', () => {
    expect(deviceRowLabel('Front desk', true)).toEqual({
      label: 'Front desk',
      shared: true,
      addressShown: false,
    })
  })

  it('cannot approve a shared session as a device for later joins', () => {
    expect(canApproveAsDevice(true)).toBe(false)
    expect(canApproveAsDevice(false)).toBe(true)
  })
})

describe('recovery and the stated limits (ENC-887, ENC-889)', () => {
  it('warns once on a shared device and does not block', () => {
    const warning = recoveryWarning(true)
    expect(warning.shown).toBe(true)
    expect(warning.blocking).toBe(false)
    expect(warning.remedies).toEqual(['print_the_new_key', 'remove_the_device_after'])
    expect(recoveryWarning(false).shown).toBe(false)
  })

  it('states what the setting cannot promise', () => {
    expect(sharedLimits()).toEqual([...SHARED_LIMITS])
    expect(sharedLimits()).toHaveLength(5)
  })
})
