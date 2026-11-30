import { describe, expect, it } from 'vitest'
import {
  countdownLabel,
  coveragePace,
  examDrivesPlanning,
  medianOf,
  nearestExamForCourse,
  paceLine,
  paceMovement,
  remainingWork,
  studyDaysLeft,
} from '../src/coverage-pace/index'

// 2026-11-30 is a Monday. Rest days: Friday (5) and Saturday (6) as in Cairo.
const REST_FRI_SAT = (1 << 5) | (1 << 6)
const L = (estMinutes: number | null, completedAt: string | null = null) => ({
  estMinutes,
  completedAt,
})

describe('countdown (PLN-120)', () => {
  it('counts whole days and switches to one word on the day', () => {
    expect(countdownLabel('2026-12-10', '2026-11-30')).toEqual({ kind: 'days', days: 10 })
    expect(countdownLabel('2026-11-30', '2026-11-30')).toEqual({ kind: 'today' })
    expect(countdownLabel('2026-11-29', '2026-11-30')).toEqual({ kind: 'past', daysAgo: 1 })
  })
  it('crosses a month end by day key, not hours', () => {
    expect(countdownLabel('2027-01-01', '2026-12-31')).toEqual({ kind: 'days', days: 1 })
  })
  it('an exam stops driving planning the day after it', () => {
    expect(examDrivesPlanning('2026-12-01', '2026-12-01')).toBe(true)
    expect(examDrivesPlanning('2026-12-01', '2026-12-02')).toBe(false)
  })
  it('picks the nearest live exam for a course and ignores course-less rows', () => {
    const exams = [
      { id: 1, courseId: 7, date: '2026-11-20' }, // past
      { id: 2, courseId: 7, date: '2026-12-20' },
      { id: 3, courseId: 7, date: '2026-12-05' },
      { id: 4, courseId: null, date: '2026-12-01' },
      { id: 5, courseId: 8, date: '2026-12-02' },
    ]
    expect(nearestExamForCourse(exams, 7, '2026-11-30')?.id).toBe(3)
    expect(nearestExamForCourse(exams, 9, '2026-11-30')).toBeNull()
  })
})

describe('study days left', () => {
  it('runs through the day before the exam and skips rest weekdays', () => {
    // Mon 30 Nov .. Sun 6 Dec, exam Mon 7 Dec: Fri 4 and Sat 5 rest.
    const days = studyDaysLeft('2026-11-30', '2026-12-07', REST_FRI_SAT)
    expect(days).toEqual(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-06'])
  })
  it('skips listed days off and returns none when the exam is today', () => {
    expect(studyDaysLeft('2026-11-30', '2026-12-02', 0, new Set(['2026-11-30']))).toEqual([
      '2026-12-01',
    ])
    expect(studyDaysLeft('2026-12-02', '2026-12-02', 0)).toEqual([])
  })
  it('is bounded for absurd horizons', () => {
    expect(studyDaysLeft('2026-01-01', '2100-01-01', 0).length).toBeLessThanOrEqual(4001)
  })
})

describe('remaining work (PLN-121 rules 1 and 4)', () => {
  it('sums estimates of incomplete lessons only', () => {
    const r = remainingWork([L(30), L(45, '2026-11-01'), L(60)])
    expect(r).toEqual({ minutes: 90, lessons: 2, estimated: 0 })
  })
  it('uses the course median for lessons with no estimate and counts them', () => {
    // Median of known estimates (all lessons, done or not): 20, 40, 60 -> 40.
    const r = remainingWork([L(20, '2026-11-01'), L(40), L(60), L(null), L(0)])
    expect(r.minutes).toBe(40 + 60 + 40 + 40)
    expect(r.estimated).toBe(2)
  })
  it('median handles even counts and empty', () => {
    expect(medianOf([10, 20, 30, 40])).toBe(25)
    expect(medianOf([])).toBeNull()
  })
  it('lessons with no estimate and no known median add nothing', () => {
    expect(remainingWork([L(null)])).toEqual({ minutes: 0, lessons: 1, estimated: 0 })
  })
})

describe('coverage pace (PLN-121)', () => {
  const base = {
    today: '2026-11-30',
    examDay: '2026-12-07',
    restWeekdays: REST_FRI_SAT,
    capacityPerDay: 60,
  }
  it('uses the learner study days, not a flat seven', () => {
    const p = coveragePace({ ...base, lessons: [L(300)] })
    expect(p).toMatchObject({
      kind: 'pace',
      studyDays: 5,
      perDayMinutes: 60,
      deficitPerDay: 0,
      percentOver: 0,
    })
  })
  it('shows a deficit in minutes per day and percent over capacity', () => {
    const p = coveragePace({ ...base, lessons: [L(450)] })
    expect(p).toMatchObject({ perDayMinutes: 90, deficitPerDay: 30, percentOver: 50 })
    expect(paceLine(p)).toBe(
      '90 min per study day over 5 study days. That is 30 min per day (50%) over your capacity.',
    )
  })
  it('says how many lessons were estimated', () => {
    const p = coveragePace({ ...base, lessons: [L(100), L(null), L(null)] })
    expect(paceLine(p)).toContain('2 lessons estimated from the course median')
  })
  it('a finished course shows no pace and says only review remains', () => {
    const p = coveragePace({ ...base, lessons: [L(30, '2026-11-01')] })
    expect(p).toEqual({ kind: 'review-only' })
    expect(paceLine(p)).toBe('All lessons are done. Only review remains.')
  })
  it('no study days left is its own state', () => {
    const p = coveragePace({ ...base, examDay: '2026-11-30', lessons: [L(30)] })
    expect(p).toEqual({ kind: 'no-days', remainingMinutes: 30 })
    expect(paceLine(p)).toContain('no study days')
  })
  it('a far-away exam still gets a pace line', () => {
    const p = coveragePace({ ...base, examDay: '2027-11-30', lessons: [L(600)] })
    expect(p.kind).toBe('pace')
  })
  it('zero capacity counts any work as fully over', () => {
    const p = coveragePace({ ...base, capacityPerDay: 0, lessons: [L(100)] })
    expect(p).toMatchObject({ deficitPerDay: 20, percentOver: 100 })
  })
  it('keeps the previous pace to show movement', () => {
    const a = coveragePace({ ...base, lessons: [L(450)] })
    const b = coveragePace({ ...base, lessons: [L(300)] })
    expect(paceMovement(a, b)).toBe(-30)
    expect(paceMovement(null, b)).toBeNull()
    expect(paceMovement({ kind: 'review-only' }, b)).toBeNull()
  })
  it('a fit is stated plainly', () => {
    expect(paceLine(coveragePace({ ...base, lessons: [L(60)] }))).toBe(
      '12 min per study day over 5 study days. That fits your capacity.',
    )
  })
})
