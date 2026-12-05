import { sessionsToCancel, STOP_NOTICE_LEAD_MS } from '../src/tutoring/lifecycle'
import { describe, expect, it } from 'vitest'
import {
  availabilityLabel,
  knownZone,
  occurrences,
  validateWindow,
  viewerOccurrences,
  windowStatement,
  zonedWallToUtc,
  type AvailabilityWindow,
} from '../src/tutoring/availability'
import {
  MISSED_WINDOW_MS,
  SESSION_RECORD_FIELDS,
  canMarkMissed,
  matchTutors,
  noteVisibleTo,
  requestExpired,
  sessionExpired,
  sessionState,
  validDeclineReason,
  validateNote,
  type SessionRecord,
  type TutorProfile,
} from '../src/tutoring/matching'

const w = (id: string, weekday: number, startMin: number, endMin: number): AvailabilityWindow => ({
  id,
  weekday,
  startMin,
  endMin,
})

describe('availability windows', () => {
  it('refuses short, overlapping, bad and too many windows', () => {
    expect(validateWindow({ weekday: 1, startMin: 600, endMin: 620 }, [])).toEqual({
      code: 'too_short',
      minMinutes: 30,
    })
    expect(
      validateWindow({ weekday: 1, startMin: 600, endMin: 700 }, [w('a', 1, 650, 800)]),
    ).toEqual({
      code: 'overlap',
      withId: 'a',
    })
    expect(
      validateWindow({ weekday: 2, startMin: 600, endMin: 700 }, [w('a', 1, 650, 800)]),
    ).toBeNull()
    expect(validateWindow({ weekday: 9, startMin: 600, endMin: 700 }, [])).toEqual({
      code: 'bad_time',
    })
    const twenty = Array.from({ length: 20 }, (_, i) => w(`w${i}`, i % 7, 0, 30))
    expect(validateWindow({ weekday: 3, startMin: 600, endMin: 700 }, twenty)).toEqual({
      code: 'too_many',
      max: 20,
    })
  })
  it('converts a wall time in the tutor zone to UTC, across a clock change', () => {
    // Cairo is UTC+2 in January.
    expect(new Date(zonedWallToUtc(2026, 1, 12, 10 * 60, 'Africa/Cairo')).toISOString()).toBe(
      '2026-01-12T08:00:00.000Z',
    )
    // New York is UTC-5 in January and UTC-4 in July.
    expect(new Date(zonedWallToUtc(2026, 1, 12, 9 * 60, 'America/New_York')).toISOString()).toBe(
      '2026-01-12T14:00:00.000Z',
    )
    expect(new Date(zonedWallToUtc(2026, 7, 13, 9 * 60, 'America/New_York')).toISOString()).toBe(
      '2026-07-13T13:00:00.000Z',
    )
  })
  it('rolls a Monday window forward weekly and drops past times', () => {
    // 2026-01-12 is a Monday.
    const windows = [w('mon', 1, 10 * 60, 11 * 60)]
    const from = Date.parse('2026-01-12T09:30:00Z')
    const occ = occurrences(windows, 'Africa/Cairo', from, from + 15 * 86_400_000)
    // The Jan 12 window ended at 09:00Z, before `from`, so the first offer is the next Monday.
    expect(occ.map((o) => new Date(o.startsAt).toISOString())).toEqual([
      '2026-01-19T08:00:00.000Z',
      '2026-01-26T08:00:00.000Z',
    ])
    expect(occ[0]!.tutorZone).toBe('Africa/Cairo')
    expect(occurrences(windows, 'Africa/Cairo', from, from + 15 * 86_400_000, true)).toEqual([])
  })
  it('tells paused apart from none stated', () => {
    expect(availabilityLabel([], false)).toBe('none_stated')
    expect(availabilityLabel([w('a', 1, 0, 60)], true)).toBe('paused')
    expect(availabilityLabel([w('a', 1, 0, 60)], false)).toBe('available')
  })
})

describe('matching', () => {
  const now = Date.parse('2026-01-12T00:00:00Z')
  const occ = (start: number) => ({
    windowId: 'x',
    startsAt: now + start,
    endsAt: now + start + 3_600_000,
    tutorZone: 'UTC',
  })
  const tutor = (userId: string, over: Partial<TutorProfile> = {}): TutorProfile => ({
    userId,
    courses: ['c1'],
    taughtBefore: [],
    occurrences: [occ(86_400_000)],
    declinesOfLearner: 0,
    ...over,
  })
  it('filters by course, window in range and two earlier declines', () => {
    const r = matchTutors(
      { learnerId: 'L', courseId: 'c1' },
      [
        tutor('ok'),
        tutor('wrong-course', { courses: ['c2'] }),
        tutor('no-window', { occurrences: [] }),
        tutor('far', { occurrences: [occ(30 * 86_400_000)] }),
        tutor('declined', { declinesOfLearner: 2 }),
        tutor('L'),
      ],
      now,
    )
    expect(r.shown.map((c) => c.tutorId)).toEqual(['ok'])
  })
  it('orders by earliest window, then prior teaching, never by rating, and caps at ten', () => {
    const tutors = [
      tutor('late', { occurrences: [occ(3 * 86_400_000)] }),
      tutor('early-new', { occurrences: [occ(1_000)] }),
      tutor('early-taught', { occurrences: [occ(1_000)], taughtBefore: ['c1'] }),
      ...Array.from({ length: 11 }, (_, i) =>
        tutor(`t${i}`, { occurrences: [occ(5 * 86_400_000 + i)] }),
      ),
    ]
    const r = matchTutors({ learnerId: 'L', courseId: 'c1' }, tutors, now)
    expect(r.shown.slice(0, 3).map((c) => c.tutorId)).toEqual(['early-taught', 'early-new', 'late'])
    expect(r.shown).toHaveLength(10)
    expect(r.others).toBe(4)
  })
  it('expires an open request at 72 hours and checks decline reasons', () => {
    expect(requestExpired(0, 72 * 3_600_000 - 1)).toBe(false)
    expect(requestExpired(0, 72 * 3_600_000)).toBe(true)
    expect(validDeclineReason('busy')).toBe(true)
    expect(validDeclineReason('i dislike them')).toBe(false)
  })
})

describe('session record', () => {
  const s = (over: Partial<SessionRecord> = {}): SessionRecord => ({
    startsAt: 0,
    endsAt: 1000,
    tutorId: 't',
    learnerId: 'l',
    courseId: 'c',
    topic: null,
    notes: { tutor: 'a', learner: 'b' },
    sharedNotes: { tutor: false, learner: true },
    markedMissedBy: null,
    confirmedBy: [],
    ...over,
  })
  it('is held when both confirm or when the end passes unmarked, and missed when marked', () => {
    expect(sessionState(s(), 500)).toBe('scheduled')
    expect(sessionState(s(), 1000)).toBe('held')
    expect(sessionState(s({ confirmedBy: ['t', 'l'] }), 10)).toBe('held')
    expect(sessionState(s({ markedMissedBy: 'l' }), 5000)).toBe('missed')
  })
  it('lets only the two parties mark missed, within 48 hours of the end', () => {
    expect(canMarkMissed(s(), 'l', 1000)).toBe(true)
    expect(canMarkMissed(s(), 'l', 1000 + MISSED_WINDOW_MS + 1)).toBe(false)
    expect(canMarkMissed(s(), 'teacher', 1000)).toBe(false)
    expect(canMarkMissed(s(), 'l', 500)).toBe(false)
  })
  it('keeps notes private unless shared, and to the two parties only', () => {
    expect(noteVisibleTo(s(), 'l', 'tutor')).toBe(false)
    expect(noteVisibleTo(s(), 't', 'tutor')).toBe(true)
    expect(noteVisibleTo(s(), 't', 'learner')).toBe(true)
    expect(noteVisibleTo(s(), 'teacher', 'learner')).toBe(false)
    expect(validateNote('x'.repeat(500))).toBe(true)
    expect(validateNote('x'.repeat(501))).toBe(false)
  })
  it('has no money field and expires after 12 months', () => {
    for (const f of SESSION_RECORD_FIELDS)
      expect(/price|pay|rate|amount|cost|fee/i.test(f)).toBe(false)
    expect(sessionExpired(s(), 1000 + 365 * 86_400_000)).toBe(true)
    expect(sessionExpired(s(), 1000 + 364 * 86_400_000)).toBe(false)
  })
})

describe('a learner reading a tutor window in their own zone', () => {
  const occ = (startsAt: number, tutorZone: string) => ({
    windowId: 'w1',
    startsAt,
    endsAt: startsAt + 3_600_000,
    tutorZone,
  })

  it('converts to the learner zone and names the tutor zone', () => {
    // 09:00-10:00 in Cairo on Monday 12 January 2026 is 07:00-08:00 in London.
    const [v] = viewerOccurrences(
      [occ(Date.parse('2026-01-12T07:00:00Z'), 'Africa/Cairo')],
      'Europe/London',
      'en',
    )
    expect(v!.viewerZone).toBe('Europe/London')
    expect(v!.viewerLine).toContain('07:00-08:00')
    expect(v!.tutorLine).toContain('09:00-10:00')
    expect(windowStatement(v!)).toContain('(Africa/Cairo)')
  })

  it('follows a daylight saving change in the learner zone', () => {
    // London moves to summer time on 29 March 2026; the same Cairo window shifts by an hour.
    const before = viewerOccurrences(
      [occ(Date.parse('2026-03-22T07:00:00Z'), 'Africa/Cairo')],
      'Europe/London',
      'en',
    )[0]!
    const after = viewerOccurrences(
      [occ(Date.parse('2026-04-05T07:00:00Z'), 'Africa/Cairo')],
      'Europe/London',
      'en',
    )[0]!
    expect(before.viewerLine).toContain('07:00-08:00')
    expect(after.viewerLine).toContain('08:00-09:00')
    expect(after.tutorLine).toContain('09:00-10:00')
  })

  it('falls back to the tutor zone when the learner zone is unknown', () => {
    const [v] = viewerOccurrences(
      [occ(Date.parse('2026-01-12T07:00:00Z'), 'Africa/Cairo')],
      'Mars/Olympus',
      'en',
    )
    expect(v!.viewerZone).toBe('Africa/Cairo')
    expect(v!.viewerLine).toContain('09:00-10:00')
    expect(knownZone('Mars/Olympus')).toBe(false)
    expect(knownZone('Africa/Cairo')).toBe(true)
  })
})

describe('a stop picks the sessions it cancels', () => {
  it('takes only sessions that have not started inside the lead', () => {
    const now = Date.UTC(2026, 11, 20, 9, 0)
    const rows = [
      { id: 'past', startsAt: now - 60_000 },
      { id: 'soon', startsAt: now + 2 * 86_400_000 },
      { id: 'edge', startsAt: now + STOP_NOTICE_LEAD_MS },
      { id: 'far', startsAt: now + STOP_NOTICE_LEAD_MS + 1 },
    ]
    expect(sessionsToCancel(rows, now).map((r) => r.id)).toEqual(['soon', 'edge'])
  })
})
