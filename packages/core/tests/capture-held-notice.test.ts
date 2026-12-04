/**
 * The held-mail notice (CAP-21, EML-004 rule 4, CST-008 rule 3): `allowListNotice` decides when the
 * receiver records a notice, `digestNotification` and `heldNoticeDue` decide when the client shows
 * it. The clock is injected, so none of this waits.
 */
import { describe, expect, it } from 'vitest'
import { allowListNotice } from '../src/capture/mail-limits'
import { digestNotification, heldNoticeDue } from '../src/capture/capture-notifications'

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
const T0 = Date.parse('2026-12-04T10:00:00.000Z')

describe('allowListNotice', () => {
  const allow = ['vip@example.com', 'Partner.example']

  it('notifies for an allow-listed address that was never told about', () => {
    expect(allowListNotice('vip@example.com', allow, null, T0).notify).toBe(true)
  })

  it('matches a domain rule and ignores case', () => {
    expect(allowListNotice('Anyone@PARTNER.example', allow, null, T0).notify).toBe(true)
  })

  it('does not notify for a sender who is not on the list', () => {
    expect(allowListNotice('stranger@example.com', allow, null, T0)).toEqual({
      notify: false,
      reason: null,
    })
    expect(allowListNotice('x@notpartner.example', allow, null, T0).notify).toBe(false)
  })

  it('notifies once a day: not within 24 hours, again after', () => {
    expect(allowListNotice('vip@example.com', allow, T0, T0 + HOUR).notify).toBe(false)
    expect(allowListNotice('vip@example.com', allow, T0, T0 + DAY - 1).notify).toBe(false)
    expect(allowListNotice('vip@example.com', allow, T0, T0 + DAY).notify).toBe(true)
  })
})

describe('heldNoticeDue', () => {
  const base = { notifiedAt: T0, shownAt: null, heldCount: 1, notificationsEnabled: true, now: T0 }

  it('shows the first notice', () => {
    expect(heldNoticeDue(base).show).toBe(true)
  })

  it('shows nothing when notifications are off, and the count stays the record', () => {
    expect(heldNoticeDue({ ...base, notificationsEnabled: false }).show).toBe(false)
  })

  it('shows nothing when nothing is held or no notice was recorded', () => {
    expect(heldNoticeDue({ ...base, heldCount: 0 }).show).toBe(false)
    expect(heldNoticeDue({ ...base, notifiedAt: null }).show).toBe(false)
  })

  it('does not show the same recorded notice twice', () => {
    expect(heldNoticeDue({ ...base, shownAt: T0, now: T0 + 2 * DAY }).show).toBe(false)
  })

  it('holds a newer notice back until the digest day has passed', () => {
    const shownAt = T0 - HOUR
    expect(heldNoticeDue({ ...base, shownAt, now: T0 }).show).toBe(false)
    expect(digestNotification(shownAt, T0 + DAY).notify).toBe(true)
    expect(heldNoticeDue({ ...base, shownAt, now: shownAt + DAY }).show).toBe(true)
  })
})
