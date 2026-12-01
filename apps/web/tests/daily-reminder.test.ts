import { beforeEach, describe, expect, it } from 'vitest'
import {
  defaultNotificationPrefs,
  type NotificationPrefs,
} from '@learning-hub/core/notification-center'
import {
  claimDailyReminder,
  LAST_FIRE_KEY,
  planDailyReminder,
  releaseDailyReminder,
  resetDailyReminderClaims,
} from '@/lib/daily-reminder'

// The claim is idempotent per process as well as per storage (NTI-104), so each case
// starts from a fresh page load.
beforeEach(() => resetDailyReminderClaims())

function fakeStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial))
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  }
}

describe('daily reminder claim', () => {
  it('first claim of a day returns true and stores the day', () => {
    const s = fakeStorage()
    expect(claimDailyReminder(s, '2026-11-29')).toBe(true)
    expect(s.getItem(LAST_FIRE_KEY)).toBe('2026-11-29')
  })

  it('second claim the same day returns false', () => {
    const s = fakeStorage()
    expect(claimDailyReminder(s, '2026-11-29')).toBe(true)
    expect(claimDailyReminder(s, '2026-11-29')).toBe(false)
  })

  it('claim on a new day returns true', () => {
    const s = fakeStorage({ [LAST_FIRE_KEY]: '2026-11-28' })
    expect(claimDailyReminder(s, '2026-11-29')).toBe(true)
    expect(s.getItem(LAST_FIRE_KEY)).toBe('2026-11-29')
  })

  it('release removes the key only when it equals the day, so a failed delivery frees the day', () => {
    const s = fakeStorage()
    claimDailyReminder(s, '2026-11-29')
    releaseDailyReminder(s, '2026-11-29')
    expect(s.getItem(LAST_FIRE_KEY)).toBeNull()
    expect(claimDailyReminder(s, '2026-11-29')).toBe(true)
  })

  it("release after another day's claim leaves it alone", () => {
    const s = fakeStorage({ [LAST_FIRE_KEY]: '2026-11-30' })
    releaseDailyReminder(s, '2026-11-29')
    expect(s.getItem(LAST_FIRE_KEY)).toBe('2026-11-30')
  })
})

describe('planDailyReminder (NTI-151)', () => {
  const prefs = (over: Partial<NotificationPrefs> = {}): NotificationPrefs => ({
    ...defaultNotificationPrefs(),
    ...over,
  })
  const at = (hhmm: string) => new Date(`2026-12-01T${hhmm}:00.000Z`)

  it('sends when the device opted in and the policy allows it', () => {
    expect(
      planDailyReminder({ optIn: true, channel: 'review_due', prefs: prefs(), now: at('10:00') }),
    ).toEqual({ send: true, reason: 'deliver' })
  })

  it('never sends without the device opt-in', () => {
    expect(
      planDailyReminder({ optIn: false, channel: 'review_due', prefs: prefs(), now: at('10:00') }),
    ).toEqual({ send: false, reason: 'opted_out' })
  })

  it('stops when notifications are turned off in settings', () => {
    expect(
      planDailyReminder({
        optIn: true,
        channel: 'review_due',
        prefs: prefs({ masterEnabled: false }),
        now: at('10:00'),
      }),
    ).toEqual({ send: false, reason: 'suppress_master' })
  })

  it('stops on the channel the user switched off', () => {
    const base = defaultNotificationPrefs()
    const channel = base.channels.review_due!
    const off = prefs({
      channels: { ...base.channels, review_due: { ...channel, enabled: false } },
    })
    expect(
      planDailyReminder({ optIn: true, channel: 'review_due', prefs: off, now: at('10:00') }),
    ).toEqual({ send: false, reason: 'suppress_channel' })
  })

  it('stops inside quiet hours and during do-not-disturb', () => {
    const quiet = prefs({ quietHours: { enabled: true, start: '22:00', end: '07:00' } })
    expect(
      planDailyReminder({ optIn: true, channel: 'review_due', prefs: quiet, now: at('23:30') }),
    ).toEqual({ send: false, reason: 'suppress_quiet_hours' })
    expect(
      planDailyReminder({
        optIn: true,
        channel: 'review_due',
        prefs: prefs({ doNotDisturbUntil: '2026-12-01T12:00:00.000Z' }),
        now: at('10:00'),
      }),
    ).toEqual({ send: false, reason: 'suppress_dnd' })
  })

  it('stops at the daily cap', () => {
    const p = prefs()
    expect(
      planDailyReminder({
        optIn: true,
        channel: 'review_due',
        prefs: p,
        now: at('10:00'),
        deliveredToday: p.dailyCap,
      }),
    ).toEqual({ send: false, reason: 'suppress_cap' })
  })

  it('an exam reminder answers to the exam channel, not the review one', () => {
    const base = defaultNotificationPrefs()
    const exam = base.channels.exam_countdown!
    const off = prefs({
      channels: { ...base.channels, exam_countdown: { ...exam, enabled: false } },
    })
    expect(
      planDailyReminder({ optIn: true, channel: 'exam_countdown', prefs: off, now: at('10:00') }),
    ).toEqual({ send: false, reason: 'suppress_channel' })
    expect(
      planDailyReminder({ optIn: true, channel: 'review_due', prefs: off, now: at('10:00') }).send,
    ).toBe(true)
  })
})
