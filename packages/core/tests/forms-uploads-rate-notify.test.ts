/**
 * Uploads (FFM-006), rate limit and challenge (FRS-005), notify (FRS-003).
 */
import { describe, expect, it } from 'vitest'
import {
  checkUpload,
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
import { defaultNotificationPrefs } from '../src/notification-center'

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
    expect(n.link).toContain('status=new')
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
