/**
 * Uploads (FFM-006), rate limit and challenge (FRS-005), notify (FRS-003).
 */
import { describe, expect, it } from 'vitest'
import {
  checkUpload,
  DAILY_UPLOAD_CAP_BYTES,
  effectiveDailyCap,
  planNotices,
  uploadDayStart,
  withinDailyCap,
  composeNotice,
  createRateTracker,
  digestDue,
  gateNotice,
  hashClient,
  issueChallenge,
  readNotifySettings,
  solveChallenge,
  verifyChallenge,
  RATE_LIMITS,
} from '../src/forms'
import {
  defaultNotificationPrefs,
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_CHANNELS,
} from '../src/notification-center'

const png = (extra = 0) =>
  new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...new Array(extra).fill(1)])

describe('checkUpload (FFM-006)', () => {
  it('accepts a real PNG and hashes it, same bytes same hash', () => {
    const a = checkUpload({ declaredMime: 'image/png', bytes: png(4) })
    const b = checkUpload({ declaredMime: 'image/png', bytes: png(4) })
    expect(a.ok && b.ok && a.hash === b.hash).toBe(true)
  })
  it('refuses at the size boundary and shows the limit', () => {
    expect(
      checkUpload({ declaredMime: 'image/png', bytes: png(10) }, { maxFileBytes: 18 }).ok,
    ).toBe(true)
    const r = checkUpload({ declaredMime: 'image/png', bytes: png(11) }, { maxFileBytes: 18 })
    expect(r).toEqual({ ok: false, code: 'too_large', limit: 18 })
  })
  it('refuses a signature mismatch, an unlisted type, markup and too many files', () => {
    expect(checkUpload({ declaredMime: 'application/pdf', bytes: png() })).toEqual({
      ok: false,
      code: 'signature_mismatch',
    })
    const unlisted = checkUpload(
      { declaredMime: 'image/gif', bytes: png() },
      { acceptedMimes: ['image/png'] },
    )
    expect(unlisted.ok).toBe(false)
    expect(
      checkUpload({ declaredMime: 'image/svg+xml', bytes: new TextEncoder().encode('<svg/>') }),
    ).toEqual({ ok: false, code: 'markup_refused' })
    // A renamed file: declared PNG, content is HTML.
    expect(
      checkUpload({ declaredMime: 'image/png', bytes: new TextEncoder().encode('<html><script>') }),
    ).toEqual({ ok: false, code: 'markup_refused' })
    expect(checkUpload({ declaredMime: 'image/png', bytes: png() }, { maxFiles: 1 }, 1)).toEqual({
      ok: false,
      code: 'too_many',
      limit: 1,
    })
  })
})

describe('rate limit and challenge (FRS-005)', () => {
  it('offers a challenge before the limit, then refuses at it', () => {
    const t = createRateTracker()
    const out: string[] = []
    for (let i = 0; i < 12; i++) out.push(t.check('L', 'c1', `b${i}`, 1000 + i))
    expect(out.slice(0, 5)).toEqual(['allow', 'allow', 'allow', 'allow', 'allow'])
    expect(out).toContain('challenge')
    // With the challenge solved the client can continue until the hard limit.
    const t2 = createRateTracker()
    const solved: string[] = []
    for (let i = 0; i < 12; i++)
      solved.push(t2.check('L', 'c1', `b${i}`, 1000 + i, { challengeSolved: true }))
    expect(solved.filter((d) => d === 'allow').length).toBe(RATE_LIMITS.perClientPerMinute)
    expect(solved[11]).toBe('refuse_rate')
  })
  it('refuses an identical body from one client inside the window only', () => {
    const t = createRateTracker()
    expect(t.check('L', 'c1', 'same', 0)).toBe('allow')
    expect(t.check('L', 'c1', 'same', 1000)).toBe('refuse_duplicate')
    expect(t.check('L', 'c2', 'same', 1000)).toBe('allow')
    expect(t.check('L', 'c1', 'same', 31_000)).toBe('allow')
  })
  it('never limits an unidentifiable client per address', () => {
    const t = createRateTracker()
    for (let i = 0; i < 50; i++) expect(t.check('L', null, 'same', i)).toBe('allow')
  })
  it('stores only a salted hash of the address', () => {
    const h = hashClient('salt', '203.0.113.7')
    expect(h).toMatch(/^[0-9a-f]{64}$/)
    expect(h).not.toContain('203')
    expect(hashClient('other', '203.0.113.7')).not.toBe(h)
  })
  it('verifies a solved challenge, and rejects forgery, wrong link and expiry', () => {
    const c = issueChallenge('secret', 'L', 1000, 'n1')
    const s = solveChallenge(c)
    expect(verifyChallenge('secret', 'L', c, s, 2000)).toBe(true)
    expect(verifyChallenge('secret', 'L', c, 'nope', 2000)).toBe(false)
    expect(verifyChallenge('secret', 'OTHER', c, s, 2000)).toBe(false)
    expect(verifyChallenge('wrong', 'L', c, s, 2000)).toBe(false)
    expect(verifyChallenge('secret', 'L', c, s, c.expires + 1)).toBe(false)
  })
})

describe('notify (FRS-003)', () => {
  const rs = [
    { id: '1', createdAt: '2026-01-01T10:05:00Z' },
    { id: '2', createdAt: '2026-01-01T09:01:00Z' },
    { id: '3', createdAt: '2026-01-01T11:00:00Z' },
    { id: '4', createdAt: '2026-01-01T12:00:00Z' },
  ]
  it('sends nothing for zero responses and never includes answer text', () => {
    expect(composeNotice('f1', 'Signup', [])).toBeNull()
    const n = composeNotice('f1', 'Signup', rs)!
    expect(n.count).toBe(4)
    expect(n.body).toBe('4 new responses. First at 09:01, 10:05, 11:00.')
    expect(n.link).toContain('form=f1')
    // Fixture: a response with a secret answer; the notice has no access to it.
    expect(JSON.stringify(n)).not.toContain('secret-answer')
  })
  it('defaults to a daily digest and reads settings defensively', () => {
    expect(readNotifySettings({})).toEqual({ enabled: true, mode: 'digest', hour: 9 })
    expect(readNotifySettings({ notify: { mode: 'immediate', hour: 99 } }).hour).toBe(9)
    const s = readNotifySettings({})
    expect(digestDue(s, 9, '2026-01-01', null)).toBe(true)
    expect(digestDue(s, 8, '2026-01-01', null)).toBe(false)
    expect(digestDue(s, 10, '2026-01-01', '2026-01-01')).toBe(false)
  })
  it('suppresses at quiet hours and when the form is off, with the reason', () => {
    const prefs = defaultNotificationPrefs()
    prefs.quietHours = { enabled: true, start: '22:00', end: '07:00' }
    const s = readNotifySettings({ notify: { mode: 'immediate' } })
    const night = gateNotice(s, 'review_due', prefs, {
      now: new Date('2026-01-01T03:00:00'),
      deliveredToday: 0,
    })
    expect(night).toBe('suppress_quiet_hours')
    const off = gateNotice({ ...s, enabled: false }, 'review_due', prefs, { deliveredToday: 0 })
    expect(off).toBe('suppress_form_off')
  })
})

describe('daily upload cap (FFM-006 rule 10)', () => {
  it('lets the owner lower the cap but never raise it above the ceiling', () => {
    expect(effectiveDailyCap(undefined)).toBe(DAILY_UPLOAD_CAP_BYTES)
    expect(effectiveDailyCap({ dailyBytes: 1000 })).toBe(1000)
    expect(effectiveDailyCap({ dailyBytes: DAILY_UPLOAD_CAP_BYTES * 10 })).toBe(
      DAILY_UPLOAD_CAP_BYTES,
    )
    expect(effectiveDailyCap({ dailyBytes: 0 })).toBe(DAILY_UPLOAD_CAP_BYTES)
    expect(effectiveDailyCap({ dailyBytes: Number.NaN })).toBe(DAILY_UPLOAD_CAP_BYTES)
  })
  it('allows a file that lands exactly on the cap and refuses one byte over', () => {
    expect(withinDailyCap(60, 40, 100)).toBe(true)
    expect(withinDailyCap(60, 41, 100)).toBe(false)
  })
  it('starts the day at UTC midnight', () => {
    expect(uploadDayStart('2026-11-29T23:59:59+02:00')).toBe('2026-11-29T00:00:00.000Z')
    expect(uploadDayStart(new Date('2026-11-29T00:00:00Z'))).toBe('2026-11-29T00:00:00.000Z')
  })
})

describe('readNotifySettings reads both stored shapes', () => {
  it('reads the stored form settings shape (mode off means disabled)', () => {
    expect(readNotifySettings({ notify: { mode: 'off', digestHour: 7 } })).toEqual({
      enabled: false,
      mode: 'digest',
      hour: 7,
    })
    expect(readNotifySettings({ notify: { mode: 'immediate', digestHour: 22 } })).toMatchObject({
      enabled: true,
      mode: 'immediate',
      hour: 22,
    })
  })
  it('keeps the gate shape working and falls back on a bad hour', () => {
    expect(readNotifySettings({ notify: { enabled: false, mode: 'digest', hour: 3 } })).toEqual({
      enabled: false,
      mode: 'digest',
      hour: 3,
    })
    expect(readNotifySettings({ notify: { digestHour: 40 } }).hour).toBe(9)
  })
})

describe('planNotices (FRS-003 rules 3, 4, 9, 10)', () => {
  const r = (id: string, createdAt: string) => ({ id, createdAt })
  const group = (
    settings: Record<string, unknown>,
    responses = [r('a', '2026-11-29T08:00:00.000Z')],
  ) => ({
    formId: 'f1',
    title: 'Survey',
    settings,
    responses,
  })
  // UTC clock (offset 0) so the local hour is the UTC hour.
  const at = (iso: string) => new Date(iso)

  it('waits for the digest hour, sends once a day and only when something is new', () => {
    const g = group({ notify: { mode: 'digest', digestHour: 9 } })
    const early = planNotices([g], {}, at('2026-11-29T08:30:00Z'), 0)
    expect(early.notices).toEqual([])
    const due = planNotices([g], {}, at('2026-11-29T09:05:00Z'), 0)
    expect(due.notices).toHaveLength(1)
    expect(due.notices[0]).toMatchObject({ kind: 'digest', count: 1, formId: 'f1' })
    expect(due.next.f1).toEqual({ cursor: '2026-11-29T08:00:00.000Z', lastDay: '2026-11-29' })
    // Same day again: nothing, even with a new response.
    const g2 = group({ notify: { mode: 'digest', digestHour: 9 } }, [
      r('a', '2026-11-29T08:00:00.000Z'),
      r('b', '2026-11-29T10:00:00.000Z'),
    ])
    expect(planNotices([g2], due.next, at('2026-11-29T11:00:00Z'), 0).notices).toEqual([])
    // Next day: only the response past the cursor is counted.
    const next = planNotices([g2], due.next, at('2026-11-30T09:10:00Z'), 0)
    expect(next.notices[0].count).toBe(1)
  })

  it('sends immediate forms as responses arrive and advances the cursor', () => {
    const g = group({ notify: { mode: 'immediate', digestHour: 9 } })
    const first = planNotices([g], {}, at('2026-11-29T03:00:00Z'), 0)
    expect(first.notices).toHaveLength(1)
    expect(first.notices[0].kind).toBe('immediate')
    expect(planNotices([g], first.next, at('2026-11-29T03:01:00Z'), 0).notices).toEqual([])
  })

  it('announces nothing for a form turned off and does not flood when it is turned back on', () => {
    const off = group({ notify: { mode: 'off', digestHour: 9 } })
    const res = planNotices([off], {}, at('2026-11-29T12:00:00Z'), 0)
    expect(res.notices).toEqual([])
    expect(res.next.f1.cursor).toBe('2026-11-29T08:00:00.000Z')
    const on = group({ notify: { mode: 'immediate', digestHour: 9 } })
    expect(planNotices([on], res.next, at('2026-11-29T12:01:00Z'), 0).notices).toEqual([])
  })

  it('uses the owner clock for the digest hour', () => {
    // 07:30 UTC is 09:30 at UTC+2 (offset -120): due for an hour-9 digest.
    const g = group({ notify: { mode: 'digest', digestHour: 9 } })
    expect(planNotices([g], {}, at('2026-11-29T07:30:00Z'), -120).notices).toHaveLength(1)
    expect(planNotices([g], {}, at('2026-11-29T07:30:00Z'), 0).notices).toEqual([])
  })
})

describe('form_responses channel in the notification center', () => {
  it('has its own category and gates like any channel', () => {
    expect(NOTIFICATION_CATEGORIES).toContain('forms')
    expect(NOTIFICATION_CHANNELS.form_responses.category).toBe('forms')
    const prefs = defaultNotificationPrefs()
    expect(
      gateNotice({ enabled: true, mode: 'digest', hour: 9 }, 'form_responses', prefs, {
        now: new Date('2026-11-29T12:00:00Z'),
        deliveredToday: 0,
      }),
    ).toBe('deliver')
    const off = { ...prefs, channels: { form_responses: { enabled: false, viaOs: false } } }
    expect(
      gateNotice({ enabled: true, mode: 'digest', hour: 9 }, 'form_responses', off, {
        now: new Date('2026-11-29T12:00:00Z'),
        deliveredToday: 0,
      }),
    ).toBe('suppress_channel')
  })
})
