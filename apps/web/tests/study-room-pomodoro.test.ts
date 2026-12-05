/**
 * Spec 09 page 124 (pomodoro phases in rooms), client side: COL-1274 phase notice and COL-1275
 * clock offset. The worker side (COL-1270 to COL-1273) is not covered here.
 */
import { describe, expect, it } from 'vitest'
import {
  MAX_SAMPLE_ROUND_TRIP_MS,
  RESAMPLE_INTERVAL_MS,
  chooseOffset,
  formatCountdown,
  needsResample,
  offsetFromSample,
  remainingMs,
} from '../src/study-room/clock-offset'
import { planPhaseNotice, phaseNoticeText, soundDefault } from '../src/study-room/phase-notice'

describe('COL-1275 clock offset', () => {
  it('computes the offset from the round-trip midpoint', () => {
    // Sent at 1000, back at 1100, server stamped 2050 which is local 1050 on a 100 ms trip.
    const offset = offsetFromSample({ sentAt: 1000, receivedAt: 1100, serverNow: 2050 })
    expect(offset?.offsetMs).toBe(1000)
    expect(offset?.roundTripMs).toBe(100)
    expect(offset?.measuredAt).toBe(1100)
  })

  it('ignores a sample whose round trip is over two seconds', () => {
    const slow = {
      sentAt: 0,
      receivedAt: MAX_SAMPLE_ROUND_TRIP_MS + 1,
      serverNow: 10,
    }
    expect(offsetFromSample(slow)).toBeNull()
    const edge = { sentAt: 0, receivedAt: MAX_SAMPLE_ROUND_TRIP_MS, serverNow: 10 }
    expect(offsetFromSample(edge)).not.toBeNull()
  })

  it('ignores a reply stamped before the request was sent and non-finite readings', () => {
    expect(offsetFromSample({ sentAt: 500, receivedAt: 400, serverNow: 450 })).toBeNull()
    expect(offsetFromSample({ sentAt: 0, receivedAt: 10, serverNow: Number.NaN })).toBeNull()
  })

  it('keeps the sample with the shorter round trip and replaces a stale offset', () => {
    const fast = { offsetMs: 5, roundTripMs: 40, measuredAt: 1000 }
    const slow = { offsetMs: 9, roundTripMs: 300, measuredAt: 1500 }
    expect(chooseOffset(fast, slow)).toBe(fast)
    expect(chooseOffset(slow, fast)).toBe(fast)
    const later = { offsetMs: 7, roundTripMs: 300, measuredAt: 1000 + RESAMPLE_INTERVAL_MS }
    expect(chooseOffset(fast, later)).toBe(later)
  })

  it('measures at join and again every five minutes', () => {
    expect(needsResample(null, 0)).toBe(true)
    const measured = { offsetMs: 0, roundTripMs: 10, measuredAt: 1000 }
    expect(needsResample(measured, 1000 + RESAMPLE_INTERVAL_MS - 1)).toBe(false)
    expect(needsResample(measured, 1000 + RESAMPLE_INTERVAL_MS)).toBe(true)
  })

  it('applies the offset to the countdown so a device clock minutes off does not change it', () => {
    // The device runs three minutes behind the server, so server time is local time plus three
    // minutes. The phase ends at server minute 11; the local clock reads minute 7, which is server
    // minute 10, so one minute is left whatever the device clock says.
    const offset = { offsetMs: 3 * 60_000, roundTripMs: 20, measuredAt: 0 }
    const serverEnd = 11 * 60_000
    const localNow = 7 * 60_000
    expect(remainingMs(serverEnd, localNow, offset)).toBe(60_000)
  })

  it('clamps remaining time at zero and never shows a negative countdown', () => {
    expect(remainingMs(1000, 5000, null)).toBe(0)
    expect(remainingMs(5000, 1000, null)).toBe(4000)
  })

  it('formats the countdown as minutes and seconds in the locale digits', () => {
    expect(formatCountdown(65_000, 'en')).toBe('1:05')
    expect(formatCountdown(-5, 'en')).toBe('0:00')
    expect(formatCountdown(61_000, 'en')).toBe('1:01')
  })
})

describe('COL-1274 phase end notice', () => {
  it('sound is off by default for a young member and on by default otherwise', () => {
    expect(soundDefault(true)).toBe(false)
    expect(soundDefault(false)).toBe(true)
    const young = planPhaseNotice({
      phase: 'work',
      lengthMinutes: 25,
      youngMember: true,
      soundSetting: 'default',
      reducedMotion: false,
      tabHidden: false,
      systemNoticeAllowed: false,
    })
    expect(young.playSound).toBe(false)
    expect(young.showBanner).toBe(true)
  })

  it('a sound setting the member changed wins over the default', () => {
    const base = {
      phase: 'break' as const,
      lengthMinutes: 5,
      youngMember: true,
      reducedMotion: false,
      tabHidden: false,
      systemNoticeAllowed: false,
    }
    expect(planPhaseNotice({ ...base, soundSetting: 'on' }).playSound).toBe(true)
    expect(planPhaseNotice({ ...base, youngMember: false, soundSetting: 'off' }).playSound).toBe(
      false,
    )
  })

  it('reduced motion removes the banner animation', () => {
    const plan = planPhaseNotice({
      phase: 'work',
      lengthMinutes: 25,
      youngMember: false,
      soundSetting: 'default',
      reducedMotion: true,
      tabHidden: false,
      systemNoticeAllowed: true,
    })
    expect(plan.bannerAnimated).toBe(false)
  })

  it('a hidden tab gets a system notice only when the member allowed one', () => {
    const base = {
      phase: 'work' as const,
      lengthMinutes: 25,
      youngMember: false,
      soundSetting: 'default' as const,
      reducedMotion: false,
    }
    expect(
      planPhaseNotice({ ...base, tabHidden: true, systemNoticeAllowed: true }).systemNotice,
    ).toBe(true)
    expect(
      planPhaseNotice({ ...base, tabHidden: true, systemNoticeAllowed: false }).systemNotice,
    ).toBe(false)
    expect(
      planPhaseNotice({ ...base, tabHidden: false, systemNoticeAllowed: true }).systemNotice,
    ).toBe(false)
  })

  it('the banner names the phase and its length in English and Arabic', () => {
    expect(phaseNoticeText('work', 25, 'en')).toBe('Work time starts. 25 minutes.')
    expect(phaseNoticeText('break', 5, 'en')).toBe('Break time starts. 5 minutes.')
    expect(phaseNoticeText('work', 25, 'ar')).toContain('بدأ وقت العمل')
    expect(phaseNoticeText('break', 5, 'ar')).toContain('بدأ وقت الاستراحة')
  })
})
