import { describe, expect, it } from 'vitest'
import {
  applyDismissed,
  buildNotifications,
  notificationChannelFor,
  NOTIFICATION_EXAM_HORIZON_DAYS,
  isolateBidi,
  readDismissed,
  writeDismissed,
  type NotificationsInput,
} from '../src/notifications'
import { copy } from './support/copy'

const base: NotificationsInput = {
  dueCount: 0,
  exams: [],
  streak: { current: 0, lastActiveDate: null },
  today: '2026-11-05',
  openLessons: [],
}

describe('buildNotifications', () => {
  it('empty facts → empty list (no noise)', () => {
    expect(buildNotifications(base)).toEqual([])
  })

  it('exams escalate to danger within 3 days', () => {
    const items = buildNotifications({
      ...base,
      exams: [
        { title: 'Quiz', daysLeft: 1 },
        { title: 'Final', daysLeft: 10 },
      ],
    })
    expect(items[0]).toMatchObject({ tone: 'danger', title: 'Quiz' })
    expect(items[1]).toMatchObject({ tone: 'warning', title: 'Final' })
  })

  it('flags due cards and a streak at risk (reviewed yesterday, not today)', () => {
    const items = buildNotifications({
      ...base,
      dueCount: 12,
      streak: { current: 6, lastActiveDate: '2026-11-04' },
    })
    expect(items.map((i) => i.id)).toEqual(['due', 'streak'])
    expect(items[1]!.title).toContain(copy('notifications.streak.title', { n: 6 }))
  })

  it('no streak warning when today already counted', () => {
    const items = buildNotifications({
      ...base,
      streak: { current: 6, lastActiveDate: '2026-11-05' },
    })
    expect(items.find((i) => i.id === 'streak')).toBeUndefined()
  })

  it('caps unfinished lessons at two with ids that dedupe', () => {
    const items = buildNotifications({
      ...base,
      openLessons: [
        { lessonId: 1, title: 'A' },
        { lessonId: 2, title: 'B' },
        { lessonId: 3, title: 'C' },
      ],
    })
    expect(items.filter((i) => i.id.startsWith('lesson:'))).toHaveLength(2)
  })

  it('tone boundary: 3 days is danger, 4 is warning', () => {
    const items = buildNotifications({
      ...base,
      exams: [
        { title: 'A', daysLeft: 3 },
        { title: 'B', daysLeft: 4 },
      ],
    })
    expect(items.map((i) => i.tone)).toEqual(['danger', 'warning'])
  })

  it('caps exams at two', () => {
    const exams = [1, 2, 3].map((d) => ({ title: `E${d}`, daysLeft: d }))
    expect(buildNotifications({ ...base, exams })).toHaveLength(2)
  })

  it('uses the singular title for exactly one due card', () => {
    expect(buildNotifications({ ...base, dueCount: 1 })[0]!.title).toBe('1 card due')
    expect(buildNotifications({ ...base, dueCount: 2 })[0]!.title).toBe('2 cards due')
  })

  it('streak edge cases give no item', () => {
    const zero = { current: 0, lastActiveDate: '2026-11-04' }
    const noDate = { current: 4, lastActiveDate: null }
    expect(buildNotifications({ ...base, streak: zero })).toEqual([])
    expect(buildNotifications({ ...base, streak: noDate })).toEqual([])
  })

  it('orders items exam, due, streak, lesson', () => {
    const items = buildNotifications({
      dueCount: 3,
      exams: [{ title: 'X', daysLeft: 2 }],
      streak: { current: 2, lastActiveDate: '2026-11-04' },
      today: '2026-11-05',
      openLessons: [{ lessonId: 9, title: 'L' }],
    })
    expect(items.map((i) => i.id)).toEqual(['exam:X', 'due', 'streak', 'lesson:9'])
  })

  it('says the exam is today at zero days', () => {
    const items = buildNotifications({ ...base, exams: [{ title: 'T', daysLeft: 0 }] })
    expect(items[0]!.detail).toBe('exam is today')
  })

  it('keeps ids unique when two exams share a title', () => {
    const exams = [
      { title: 'Same', daysLeft: 1 },
      { title: 'Same', daysLeft: 2 },
    ]
    expect(buildNotifications({ ...base, exams }).map((i) => i.id)).toEqual([
      'exam:Same',
      'exam:Same#2',
    ])
  })

  it('builds exam ids from the row id when given, and links to the course', () => {
    const exams = [
      { title: 'Q', daysLeft: 1, id: 7, courseId: 3 },
      { title: 'R', daysLeft: 2, id: 8, courseId: null },
    ]
    const items = buildNotifications({ ...base, exams })
    expect(items.map((i) => i.id)).toEqual(['exam:7', 'exam:8'])
    // NTI-124: the link names the exam as well as the course, so the page can highlight it;
    // with no exam id there is only the course link, and with no course the agenda default.
    expect(items.map((i) => i.href)).toEqual(['/courses/exam?id=3&exam=7', '/courses'])
  })
})

describe('dismiss (NTI-142)', () => {
  const items = buildNotifications({
    dueCount: 2,
    exams: [
      { title: 'Soon', daysLeft: 1 },
      { title: 'Later', daysLeft: 9 },
    ],
    streak: { current: 3, lastActiveDate: '2026-11-04' },
    today: '2026-11-05',
    openLessons: [],
  })

  it('hides dismissed items but never an exam due within a day', () => {
    const left = applyDismissed(items, ['due', 'exam:Soon', 'exam:Later'])
    expect(left.map((i) => i.id)).toEqual(['exam:Soon', 'streak'])
  })

  it('keeps ids for the same day and clears them on a new day', () => {
    const raw = writeDismissed(['due', 'due', 'streak'], '2026-11-05')
    expect(readDismissed(raw, '2026-11-05')).toEqual(['due', 'streak'])
    expect(readDismissed(raw, '2026-11-06')).toEqual([])
  })

  it('reads damaged storage as nothing dismissed', () => {
    for (const raw of [null, '', 'x', '{"day":1}', '[]', '{"day":"2026-11-05","ids":5}']) {
      expect(readDismissed(raw, '2026-11-05')).toEqual([])
    }
  })

  it('carries message keys and numeric params', () => {
    const due = items.find((i) => i.id === 'due')!
    expect(due.titleKey).toBe('notifications.due.title')
    expect(due.titleParams).toEqual({ n: 2 })
  })
})

describe('exam horizon (NTI-123)', () => {
  it('keeps an exam inside the horizon and drops one beyond it', () => {
    const items = buildNotifications({
      ...base,
      exams: [
        { title: 'Soon', daysLeft: 2 },
        { title: 'Months away', daysLeft: 120 },
      ],
    })
    expect(items.map((i) => i.title)).toEqual(['Soon'])
  })

  it('the horizon edge itself still shows, one day past it does not', () => {
    const atEdge = buildNotifications({
      ...base,
      exams: [{ title: 'Edge', daysLeft: NOTIFICATION_EXAM_HORIZON_DAYS }],
    })
    expect(atEdge).toHaveLength(1)
    const past = buildNotifications({
      ...base,
      exams: [{ title: 'Past', daysLeft: NOTIFICATION_EXAM_HORIZON_DAYS + 1 }],
    })
    expect(past).toEqual([])
  })

  it('a far exam does not take a slot from a nearer one fetched behind it', () => {
    const items = buildNotifications({
      ...base,
      exams: [
        { title: 'Near', daysLeft: 1 },
        { title: 'Far', daysLeft: 90 },
        { title: 'Nearer', daysLeft: 3 },
      ],
    })
    expect(items.map((i) => i.title)).toEqual(['Near', 'Nearer'])
  })

  it('ignores a NaN day count instead of showing it', () => {
    const items = buildNotifications({
      ...base,
      exams: [{ title: 'Broken', daysLeft: Number.NaN }],
    })
    expect(items).toEqual([])
  })
})

describe('streak protections (NTI-125)', () => {
  const atRisk = { current: 6, lastActiveDate: '2026-11-04' }

  it('a freeze turns the row into a covered, non-badge note', () => {
    const items = buildNotifications({
      ...base,
      today: '2026-11-05',
      streak: { ...atRisk, freezes: 2 },
    })
    const streak = items.find((i) => i.id === 'streak')!
    expect(streak.tone).toBe('info')
    expect(streak.detailKey).toBe('notifications.streak.covered')
    expect(streak.title).toContain(copy('notifications.streak.title', { n: 6 }))
  })

  it('no freeze keeps the warning exactly as before', () => {
    const items = buildNotifications({
      ...base,
      today: '2026-11-05',
      streak: { ...atRisk, freezes: 0 },
    })
    const streak = items.find((i) => i.id === 'streak')!
    expect(streak.tone).toBe('warning')
    expect(streak.detailKey).toBe('notifications.streak.detail')
  })

  it('a weekend amulet on a weekend day cannot lose anything, so no row appears', () => {
    const items = buildNotifications({
      ...base,
      today: '2026-11-07', // a Saturday
      isWeekendDay: true,
      streak: { current: 6, lastActiveDate: '2026-11-06', weekendAmulet: true },
    })
    expect(items.find((i) => i.id === 'streak')).toBeUndefined()
  })

  it('the amulet on a weekday does not silence the row', () => {
    const items = buildNotifications({
      ...base,
      today: '2026-11-05',
      isWeekendDay: false,
      streak: { ...atRisk, weekendAmulet: true },
    })
    expect(items.find((i) => i.id === 'streak')?.tone).toBe('warning')
  })
})

describe('unfinished lesson aging (NTI-132)', () => {
  it('says how long a lesson has been paused once it passes the threshold', () => {
    const items = buildNotifications({
      ...base,
      today: '2026-11-30',
      openLessons: [{ lessonId: 4, title: 'L', startedAt: '2026-10-31T09:00:00.000Z' }],
    })
    const lesson = items.find((i) => i.id === 'lesson:4')!
    expect(lesson.ageDays).toBe(30)
    expect(lesson.detailKey).toBe('notifications.lesson.age')
    expect(lesson.detailParams).toEqual({ days: 30 })
    expect(lesson.detail).toBe('paused for 30 days')
  })

  it('keeps the plain wording below the threshold', () => {
    const items = buildNotifications({
      ...base,
      today: '2026-11-30',
      openLessons: [{ lessonId: 5, title: 'L', startedAt: '2026-11-29T09:00:00.000Z' }],
    })
    const lesson = items.find((i) => i.id === 'lesson:5')!
    expect(lesson.ageDays).toBe(1)
    expect(lesson.detailKey).toBe('notifications.lesson.detail')
  })

  it('a lesson with no start date shows no age rather than a guess', () => {
    const items = buildNotifications({
      ...base,
      openLessons: [{ lessonId: 6, title: 'L', startedAt: null }],
    })
    expect(items.find((i) => i.id === 'lesson:6')!.ageDays).toBeUndefined()
  })
})

describe('channel mapping (NTI-152)', () => {
  it('names a channel for every id the builder can emit', () => {
    const items = buildNotifications({
      dueCount: 1,
      exams: [{ title: 'E', daysLeft: 2, id: 1, courseId: null }],
      streak: { current: 3, lastActiveDate: '2026-11-04' },
      today: '2026-11-05',
      openLessons: [{ lessonId: 8, title: 'L' }],
    })
    expect(items.map((i) => i.id)).toEqual(['exam:1', 'due', 'streak', 'lesson:8'])
    for (const item of items) {
      expect(notificationChannelFor(item.id), item.id).not.toBeNull()
    }
    expect(items.map((i) => notificationChannelFor(i.id))).toEqual([
      'exam_countdown',
      'review_due',
      'streak_saver',
      'curriculum_nudge',
    ])
  })

  it('an unknown id has no channel instead of borrowing one', () => {
    expect(notificationChannelFor('something-new')).toBeNull()
  })
})

describe('bidi isolation of user text (NTI-162 rule 4)', () => {
  const FSI = '\u2068'
  const PDI = '\u2069'

  it('isolates an Arabic exam title so it cannot reorder the sentence around it', () => {
    const items = buildNotifications({
      ...base,
      exams: [{ title: 'امتحان الشبكات', daysLeft: 3 }],
    })
    expect(items[0].title).toBe(`${FSI}امتحان الشبكات${PDI}`)
  })

  it('leaves a Latin title byte-identical, so English output does not change', () => {
    const items = buildNotifications({
      ...base,
      exams: [{ title: 'Networks midterm', daysLeft: 3 }],
    })
    expect(items[0].title).toBe('Networks midterm')
    expect(items[0].title).not.toContain(FSI)
  })

  it('isolates the lesson title in both the fallback and the translated parameter', () => {
    const items = buildNotifications({
      ...base,
      openLessons: [{ lessonId: 4, title: 'درس الفيزياء' }],
    })
    expect(items[0].title).toBe(`Unfinished: ${FSI}درس الفيزياء${PDI}`)
    expect(items[0].titleParams?.title).toBe(`${FSI}درس الفيزياء${PDI}`)
  })

  it('does not wrap a title twice, and never wraps an empty one', () => {
    const once = isolateBidi('امتحان')
    expect(isolateBidi(once)).toBe(once)
    expect(isolateBidi('')).toBe('')
    expect(isolateBidi('   ')).toBe('   ')
  })

  it('keeps the dismissal id on the raw title, so isolating the display changes no id', () => {
    const items = buildNotifications({
      ...base,
      exams: [{ title: 'امتحان الشبكات', daysLeft: 5 }],
    })
    expect(items[0].id).toBe('exam:امتحان الشبكات')
    expect(items[0].id).not.toContain(FSI)
  })
})

describe('NTI-141 exam ids', () => {
  const base = {
    dueCount: 0,
    // lastActiveDate is required by NotificationsInput; vitest never checked that, tsc did.
    streak: { current: 0, lastActiveDate: null, atRisk: false },
    today: '2026-12-02',
    isWeekendDay: false,
    openLessons: [],
  }

  it('uses the exam row id when the fact carries one', () => {
    const items = buildNotifications({
      ...base,
      exams: [
        { id: 41, title: 'Midterm', daysLeft: 2 },
        { id: 42, title: 'Midterm', daysLeft: 3 },
      ],
    })
    expect(items.map((i) => i.id)).toEqual(['exam:41', 'exam:42'])
  })

  it('still keeps two title-only exams distinct, with a suffix', () => {
    const items = buildNotifications({
      ...base,
      exams: [
        { title: 'Midterm', daysLeft: 2 },
        { title: 'Midterm', daysLeft: 3 },
      ],
    })
    expect(items.map((i) => i.id)).toEqual(['exam:Midterm', 'exam:Midterm#2'])
  })
})

describe('NTI-161 derivation behaviours that shipped without a test', () => {
  it('tone boundary: three days left is danger, four is warning', () => {
    const items = buildNotifications({
      ...base,
      exams: [
        { title: 'Three', daysLeft: 3, id: 1 },
        { title: 'Four', daysLeft: 4, id: 2 },
      ],
    })
    expect(items[0]).toMatchObject({ tone: 'danger', title: 'Three' })
    expect(items[1]).toMatchObject({ tone: 'warning', title: 'Four' })
  })

  it('exam cap: three exams in the horizon produce two items', () => {
    const items = buildNotifications({
      ...base,
      exams: [
        { title: 'A', daysLeft: 1, id: 1 },
        { title: 'B', daysLeft: 2, id: 2 },
        { title: 'C', daysLeft: 3, id: 3 },
      ],
    })
    expect(items).toHaveLength(2)
    expect(items.map((i) => i.title)).toEqual(['A', 'B'])
  })

  it('due title: exactly one card uses the singular form', () => {
    const [item] = buildNotifications({ ...base, dueCount: 1 })
    expect(item!.title).toBe('1 card due')
    const [plural] = buildNotifications({ ...base, dueCount: 2 })
    expect(plural!.title).toBe('2 cards due')
  })

  it('streak edge: no item without a current streak, or without a last active day', () => {
    const noCurrent = buildNotifications({
      ...base,
      streak: { current: 0, lastActiveDate: '2026-11-04' },
    })
    expect(noCurrent.map((i) => i.id)).not.toContain('streak')
    const noLastActive = buildNotifications({
      ...base,
      streak: { current: 5, lastActiveDate: null },
    })
    expect(noLastActive.map((i) => i.id)).not.toContain('streak')
  })

  it('order: every fact present gives exam, due, streak, lesson', () => {
    const items = buildNotifications({
      ...base,
      dueCount: 3,
      exams: [{ title: 'Quiz', daysLeft: 2, id: 7 }],
      streak: { current: 4, lastActiveDate: '2026-11-04' },
      openLessons: [{ lessonId: 9, title: 'Algebra', startedAt: '2026-11-03T09:00:00Z' }],
    })
    expect(items.map((i) => i.id)).toEqual(['exam:7', 'due', 'streak', 'lesson:9'])
  })

  it('zero days: an exam today says it is today', () => {
    const [item] = buildNotifications({ ...base, exams: [{ title: 'Quiz', daysLeft: 0, id: 1 }] })
    expect(item!.detail).toBe('exam is today')
    expect(item).toMatchObject({ tone: 'danger', dismissible: false })
  })
})
