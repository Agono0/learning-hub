import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'
import { ensureCatalog, ensureLanes } from '../src/i18n/catalogs/registry'
import {
  ANNOUNCEMENT_BODY_MAX,
  ANNOUNCEMENT_TITLE_MAX,
  announcementControls,
  canEditAnnouncement,
  changeNotice,
  mayPostAnnouncement,
  recipientIds,
  validateAnnouncement,
  type CourseMember,
} from '../src/courses/announcements'
import {
  attemptLimitNotice,
  attemptLimitNoticeKey,
  bestAndLatest,
  canRetake,
  decidePassed,
  reviewAttempt,
  reviewAvailable,
  validPassMark,
  validateAttempt,
  type StoredAttempt,
} from '../src/courses/exam-attempts'

describe('recording an attempt', () => {
  const ok = { score: 0.5, results: [1, 0], questionCount: 2, takenAt: '2026-01-01T10:00:00Z' }
  it('accepts a valid attempt and refuses a score of 1.2 and a short results array', () => {
    expect(validateAttempt(ok)).toBeNull()
    expect(validateAttempt({ ...ok, score: 1.2 })).toEqual({ code: 'score_out_of_range' })
    expect(validateAttempt({ ...ok, results: [1] })).toEqual({
      code: 'results_length',
      expected: 2,
      got: 1,
    })
    expect(validateAttempt({ ...ok, results: [1, 2] })).toEqual({
      code: 'result_out_of_range',
      index: 1,
    })
    expect(validateAttempt({ ...ok, takenAt: '2026-01-01T10:00:00+02:00' })).toEqual({
      code: 'bad_time',
    })
  })
})

describe('pass mark', () => {
  it('passes at exactly the mark and shows no verdict when there is no mark', () => {
    expect(decidePassed(0.7, 0.7)).toBe(true)
    expect(decidePassed(0.69, 0.7)).toBe(false)
    expect(decidePassed(1, null)).toBeNull()
  })
  it('refuses a mark of 0 or above 1', () => {
    expect(validPassMark(0)).toBe(false)
    expect(validPassMark(1.01)).toBe(false)
    expect(validPassMark(1)).toBe(true)
  })
})

describe('retakes', () => {
  const a = (id: string, score: number, takenAt: string): StoredAttempt => ({
    id,
    score,
    passed: null,
    takenAt,
  })
  const three = [
    a('1', 0.4, '2026-01-01T10:00:00Z'),
    a('2', 0.9, '2026-01-02T10:00:00Z'),
    a('3', 0.6, '2026-01-03T10:00:00Z'),
  ]
  it('labels best and latest', () => {
    const r = bestAndLatest(three)
    expect(r.best?.id).toBe('2')
    expect(r.latest?.id).toBe('3')
    expect(bestAndLatest([])).toEqual({ best: null, latest: null })
  })
  it('allows unlimited retakes by default and states it', () => {
    expect(canRetake(three, { cooldownMs: null, maxAttempts: null }, 0)).toEqual({
      allowed: true,
      attemptsLeft: null,
    })
    expect(attemptLimitNotice({ cooldownMs: null, maxAttempts: null })).toContain('as many times')
  })
  it('states the limit in the reader language when given their translator', async () => {
    await ensureCatalog('ar')
    await ensureLanes(['l9-courses-social'])
    const ar = createTranslator('ar').t
    const none = attemptLimitNotice({ cooldownMs: null, maxAttempts: null }, ar)
    expect(none).toBe(ar('l9.exam.limit.none'))
    expect(none).toMatch(/[\u0600-\u06FF]/)
    expect(none).not.toBe(attemptLimitNotice({ cooldownMs: null, maxAttempts: null }))
    expect(attemptLimitNotice({ cooldownMs: null, maxAttempts: 2 }, ar)).toContain('محاولتان')
    expect(attemptLimitNoticeKey({ cooldownMs: null, maxAttempts: 4 })).toEqual({
      key: 'l9.exam.limit.some',
      params: { n: 4 },
    })
  })
  it('refuses at the author limit and states the limit', () => {
    const d = canRetake(three, { cooldownMs: null, maxAttempts: 3 }, 0)
    expect(d).toMatchObject({ allowed: false, reason: 'limit', limit: 3 })
    expect(attemptLimitNotice({ cooldownMs: null, maxAttempts: 3 })).toContain('3 attempts')
  })
  it('refuses inside a cooldown with the time left in words', () => {
    const last = Date.parse('2026-01-03T10:00:00Z')
    const d = canRetake(three, { cooldownMs: 3_600_000, maxAttempts: null }, last + 30 * 60_000)
    expect(d).toMatchObject({ allowed: false, reason: 'cooldown', waitMs: 30 * 60_000 })
    expect(d.allowed === false && d.message).toContain('30 minutes')
    expect(
      canRetake(three, { cooldownMs: 3_600_000, maxAttempts: null }, last + 3_600_000).allowed,
    ).toBe(true)
  })
})

describe('review', () => {
  it('shows correct, missed, partial and removed questions in order', () => {
    const lines = reviewAttempt(
      [1, 0, 0.5, 1],
      ['q1', 'q2', 'q3', 'q4'],
      (q) => `unit-${q}`,
      (q) => q !== 'q4',
    )
    expect(lines.map((l) => l.status)).toEqual(['correct', 'missed', 'partial', 'removed'])
    expect(lines[1]!.unitId).toBe('unit-q2')
    expect(lines[2]!.fraction).toBe(0.5)
  })
  it('is available for 90 days', () => {
    const t = '2026-01-01T00:00:00Z'
    expect(reviewAvailable(t, Date.parse(t) + 89 * 86_400_000)).toBe(true)
    expect(reviewAvailable(t, Date.parse(t) + 90 * 86_400_000)).toBe(false)
  })
})

describe('announcements', () => {
  const m = (userId: string, over: Partial<CourseMember> = {}): CourseMember => ({
    userId,
    role: 'learner',
    enrolled: true,
    withdrawn: false,
    ...over,
  })
  const teacher = m('t', { role: 'teacher' })
  const members = [teacher, m('a'), m('b'), m('c'), m('w', { withdrawn: true })]
  it('counts three enrolled and one withdrawn as three', () => {
    expect(recipientIds(members)).toEqual(['a', 'b', 'c'])
    const r = validateAnnouncement({ title: 'Hello', body: 'Body' }, teacher, members)
    expect(r).toEqual({ ok: true, recipients: ['a', 'b', 'c'] })
  })
  it('lets a teacher post, a co-teacher unless excluded, and never a learner', () => {
    expect(mayPostAnnouncement(teacher)).toBe(true)
    expect(mayPostAnnouncement(m('x', { role: 'co_teacher' }))).toBe(true)
    expect(mayPostAnnouncement(m('x', { role: 'co_teacher', canPublish: false }))).toBe(false)
    expect(mayPostAnnouncement(m('a'))).toBe(false)
    expect(mayPostAnnouncement(undefined)).toBe(false)
  })
  it('bounds the title and body and refuses an empty audience', () => {
    const t = (title: string, body = 'b') => validateAnnouncement({ title, body }, teacher, members)
    expect(t('')).toEqual({ ok: false, error: { code: 'title_required' } })
    expect(t('x'.repeat(ANNOUNCEMENT_TITLE_MAX + 1))).toMatchObject({
      error: { code: 'title_too_long' },
    })
    expect(t('ok', 'x'.repeat(ANNOUNCEMENT_BODY_MAX + 1))).toMatchObject({
      error: { code: 'body_too_long' },
    })
    expect(validateAnnouncement({ title: 't', body: 'b' }, teacher, [teacher])).toEqual({
      ok: false,
      error: { code: 'no_recipients', count: 0 },
    })
  })
  it('has no reply or reaction and one discussion link, and cannot be edited', () => {
    expect(announcementControls('7')).toEqual({
      canReply: false,
      canReact: false,
      discussionLink: '/courses/7/discussion',
    })
    expect(canEditAnnouncement()).toBe(false)
  })
  it('builds the change notice from the record and adds one teacher sentence at most', () => {
    const rec = {
      kind: 'archive' as const,
      courseTitle: 'Algebra',
      summary: 'the course was archived',
      loses: 'new lessons',
      stays: 'your finished work',
      effectiveOn: '2026-02-01',
      enrolledCount: 4,
    }
    const n = changeNotice(rec, 'Thanks for learning with us. And a second sentence.')
    expect(n?.title).toBe('Course archived')
    expect(n?.body).toContain('the course was archived')
    expect(n?.body).toContain('Thanks for learning with us.')
    expect(n?.body).not.toContain('second sentence')
    expect(changeNotice({ ...rec, enrolledCount: 0 })).toBeNull()
  })
})
