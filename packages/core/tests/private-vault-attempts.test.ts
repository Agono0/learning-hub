import { describe, expect, it } from 'vitest'
import {
  BIOMETRIC_MAX_TRIES,
  DEFAULT_RELOCK,
  IDLE_MAX_MS,
  IDLE_MIN_MS,
  MAX_WAIT_MS,
  PICKER_HOLD_MS,
  WIPE_THRESHOLD,
  gateAttempt,
  initialAttemptState,
  lockForEvent,
  normalizeRelock,
  onBiometricSetChanged,
  recordBiometricFailure,
  recordSuccess,
  recordWrong,
  refuseRemoteUnlock,
  relockReason,
  remainingWaitMs,
  tasksOverLimit,
  timeLeftRounded,
  waitAfterWrong,
  type AttemptState,
} from '../src/private-vault'

const boot = 'boot-1'
function wrongTimes(n: number, wipeEnabled = false, startMono = 0) {
  let s: AttemptState = initialAttemptState(boot)
  let last = { wipe: false, waitMs: 0 }
  let mono = startMono
  for (let i = 0; i < n; i++) {
    const r = recordWrong(s, { mono, bootId: boot }, 1_000 + i, { wipeEnabled })
    s = r.state
    last = { wipe: r.wipe, waitMs: r.waitMs }
    mono += 1
  }
  return { s, last, mono }
}

describe('wait schedule (ENC-1044)', () => {
  it('has no wait for three tries, 5 s on the fourth, then doubles to a 15 minute cap', () => {
    expect([1, 2, 3].map(waitAfterWrong)).toEqual([0, 0, 0])
    expect(waitAfterWrong(4)).toBe(5_000)
    expect(waitAfterWrong(5)).toBe(10_000)
    expect(waitAfterWrong(6)).toBe(20_000)
    expect(waitAfterWrong(7)).toBe(40_000)
    expect(waitAfterWrong(50)).toBe(MAX_WAIT_MS)
    expect(waitAfterWrong(10_000)).toBe(MAX_WAIT_MS)
    for (let n = 1; n < 40; n++)
      expect(waitAfterWrong(n + 1)).toBeGreaterThanOrEqual(waitAfterWrong(n))
  })

  it('blocks a try during the wait and allows it after', () => {
    const { s } = wrongTimes(4, false, 100)
    // Last wrong try was at mono 103.
    expect(gateAttempt(s, { mono: 103 + 1_000, bootId: boot })).toEqual({
      allowed: false,
      waitMs: 4_000,
    })
    expect(gateAttempt(s, { mono: 103 + 5_000, bootId: boot })).toEqual({ allowed: true })
  })

  it('free tries are never gated', () => {
    const { s } = wrongTimes(3)
    expect(gateAttempt(s, { mono: 3, bootId: boot })).toEqual({ allowed: true })
  })

  it('a backward monotonic reading cannot shorten the wait', () => {
    const { s } = wrongTimes(4, false, 1_000)
    expect(remainingWaitMs(s, { mono: 0, bootId: boot })).toBe(5_000)
  })

  it('a reboot keeps the saved wait in full', () => {
    const { s } = wrongTimes(4, false, 100)
    expect(remainingWaitMs(s, { mono: 10_000_000, bootId: 'other-boot' })).toBe(5_000)
  })

  it('the counter survives a serialize round trip', () => {
    const { s } = wrongTimes(6)
    const back = JSON.parse(JSON.stringify(s)) as AttemptState
    expect(back).toEqual(s)
    expect(back.wrongCount).toBe(6)
  })
})

describe('wipe option (ENC-1046)', () => {
  it('wipes at 15 only when the person turned it on', () => {
    expect(wrongTimes(WIPE_THRESHOLD - 1, true).last.wipe).toBe(false)
    expect(wrongTimes(WIPE_THRESHOLD, true).last.wipe).toBe(true)
    expect(wrongTimes(WIPE_THRESHOLD, false).last.wipe).toBe(false)
    expect(wrongTimes(40, false).last.wipe).toBe(false)
  })
})

describe('success and the notice (ENC-1047, ENC-1049)', () => {
  it('resets the counter and carries a count and a time, never an input', () => {
    const { s } = wrongTimes(5)
    const r = recordSuccess(s, { mono: 99, bootId: boot })
    expect(r.state.wrongCount).toBe(0)
    expect(r.state.waitMs).toBe(0)
    expect(r.notice).toEqual({ wrongCount: 5, lastWrongWallMs: 1_004 })
    expect(Object.keys(r.notice!)).toEqual(['wrongCount', 'lastWrongWallMs'])
  })
  it('shows no notice when there were no wrong tries', () => {
    expect(recordSuccess(initialAttemptState(boot), { mono: 1, bootId: boot }).notice).toBeNull()
  })
})

describe('biometrics (ENC-1047)', () => {
  it('counts apart and turns off after three failures without touching the passphrase count', () => {
    let s = initialAttemptState(boot)
    for (let i = 0; i < BIOMETRIC_MAX_TRIES - 1; i++) s = recordBiometricFailure(s)
    expect(s.biometricEnabled).toBe(true)
    s = recordBiometricFailure(s)
    expect(s.biometricEnabled).toBe(false)
    expect(s.wrongCount).toBe(0)
  })
  it('a passphrase success re-enables biometrics and zeroes the biometric count', () => {
    let s = initialAttemptState(boot)
    for (let i = 0; i < 3; i++) s = recordBiometricFailure(s)
    const r = recordSuccess(s, { mono: 1, bootId: boot })
    expect(r.state.biometricEnabled).toBe(true)
    expect(r.state.biometricFailures).toBe(0)
  })
  it('a changed enrolled set disables biometrics', () => {
    expect(onBiometricSetChanged(initialAttemptState(boot)).biometricEnabled).toBe(false)
  })
})

describe('remote unlock (ENC-1048)', () => {
  it('is refused with a verdict free error', () => {
    expect(refuseRemoteUnlock()).toEqual({ ok: false, error: 'unlock_not_remote' })
  })
})

describe('relock policy (ENC-1052 to ENC-1058)', () => {
  const base = {
    settings: DEFAULT_RELOCK,
    nowMono: 0,
    lastInputMono: 0,
    backgroundSinceMono: null,
    pickerOpenSinceMono: null,
  }
  it('locks after the idle period and not before', () => {
    expect(relockReason({ ...base, nowMono: 119_999 })).toBeNull()
    expect(relockReason({ ...base, nowMono: 120_000 })).toBe('idle')
  })
  it('locks sooner in the background', () => {
    expect(relockReason({ ...base, nowMono: 14_999, backgroundSinceMono: 0 })).toBeNull()
    expect(relockReason({ ...base, nowMono: 15_000, backgroundSinceMono: 0 })).toBe('background')
  })
  it('a zero background period locks at once', () => {
    const s = normalizeRelock({ backgroundMs: 0 })
    expect(relockReason({ ...base, settings: s, nowMono: 0, backgroundSinceMono: 0 })).toBe(
      'background',
    )
  })
  it('a picker holds the vault open for up to two minutes', () => {
    const o = { ...base, backgroundSinceMono: 0, pickerOpenSinceMono: 0 }
    expect(relockReason({ ...o, nowMono: PICKER_HOLD_MS - 1 })).toBeNull()
    expect(relockReason({ ...o, nowMono: PICKER_HOLD_MS })).toBe('background')
  })
  it('clamps stored settings so a bad value cannot turn locking off', () => {
    expect(normalizeRelock({ idleMs: 1 }).idleMs).toBe(IDLE_MIN_MS)
    expect(normalizeRelock({ idleMs: 1e12 }).idleMs).toBe(IDLE_MAX_MS)
    expect(normalizeRelock({ idleMs: NaN, backgroundMs: -5 })).toEqual({
      idleMs: DEFAULT_RELOCK.idleMs,
      backgroundMs: 0,
    })
    expect(normalizeRelock(null)).toEqual(DEFAULT_RELOCK)
  })
  it('device events lock at once and unknown events do not', () => {
    expect(lockForEvent('device_sleep')).toBe('device_sleep')
    expect(lockForEvent('user_switch')).toBe('user_switch')
    expect(lockForEvent('manual')).toBe('manual')
    expect(lockForEvent('screen_rotated')).toBeNull()
  })
  it('flags a task step past ten minutes', () => {
    expect(
      tasksOverLimit(
        [
          { id: 'a', stepStartedMono: 0 },
          { id: 'b', stepStartedMono: 500_000 },
        ],
        600_000,
      ),
    ).toEqual(['a'])
  })
  it('rounds the time left up to 15 seconds', () => {
    expect(timeLeftRounded({ ...base, nowMono: 1 })).toBe(120_000)
    expect(timeLeftRounded({ ...base, nowMono: 110_000 })).toBe(15_000)
    expect(timeLeftRounded({ ...base, nowMono: 500_000 })).toBe(0)
  })
})
