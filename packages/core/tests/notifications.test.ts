import { describe, expect, it } from 'vitest'
import { buildNotifications, type NotificationsInput } from '../src/notifications'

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
    expect(items[1]!.title).toContain('6-day streak at risk')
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
    expect(items.map((i) => i.href)).toEqual(['/courses/exam?id=3', '/courses'])
  })
})
