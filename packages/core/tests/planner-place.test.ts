/**
 * PLN-110 / PLN-323 — a weekly template becomes dated blocks. These tests pin the placement rules
 * the screen promises: nothing outside study hours, nothing over a busy interval, nothing before the
 * current time on today, a long entry split into at most three blocks, and a shortfall stated in
 * minutes instead of a silently shorter day.
 */
import { describe, expect, it } from 'vitest'
import { placeWeeklyPlan, type DayCapacity } from '../src/planner/place'
import type { WeeklyPlan } from '../src/study-plan'

const plan = (
  blocks: { day: number; minutes: number; courseId?: number | null; label?: string }[],
): WeeklyPlan => ({
  weeks: 4,
  weeklyMinutes: blocks.reduce((n, b) => n + b.minutes, 0),
  restDay: null,
  blocks: blocks.map((b) => ({
    day: b.day,
    minutes: b.minutes,
    courseId: 'courseId' in b ? b.courseId! : 1,
    label: b.label ?? 'Statistics',
  })),
})

const day = (over: Partial<DayCapacity> = {}): DayCapacity => ({
  date: '2026-12-02',
  weekday: 3,
  startMinute: 9 * 60,
  endMinute: 17 * 60,
  ...over,
})

/** No two blocks of the same day may overlap — the storage index relies on it. */
function noOverlaps(blocks: { date: string; startMinute: number; endMinute: number }[]): boolean {
  const byDate = new Map<string, { startMinute: number; endMinute: number }[]>()
  for (const b of blocks) byDate.set(b.date, [...(byDate.get(b.date) ?? []), b])
  for (const list of byDate.values()) {
    const sorted = [...list].sort((a, b) => a.startMinute - b.startMinute)
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i]!.startMinute < sorted[i - 1]!.endMinute) return false
    }
  }
  return true
}

describe('placeWeeklyPlan', () => {
  it('fits a 45 minute entry into a 50 minute gap in one block', () => {
    const result = placeWeeklyPlan(plan([{ day: 3, minutes: 45 }]), [
      day({
        startMinute: 9 * 60,
        endMinute: 9 * 60 + 50,
      }),
    ])
    expect(result.blocks).toHaveLength(1)
    expect(result.blocks[0]!.minutes).toBe(45)
    expect(result.blocks[0]!.startMinute).toBe(9 * 60)
    expect(result.totalShortfallMinutes).toBe(0)
  })

  it('splits a 3 hour entry over two 1 hour gaps and one 2 hour gap into at most three blocks', () => {
    const result = placeWeeklyPlan(plan([{ day: 3, minutes: 180 }]), [
      day({
        startMinute: 9 * 60,
        endMinute: 15 * 60,
        busy: [
          { startMinute: 10 * 60, endMinute: 11 * 60 },
          { startMinute: 12 * 60, endMinute: 13 * 60 },
        ],
      }),
    ])
    expect(result.blocks.length).toBeLessThanOrEqual(3)
    expect(result.totalPlacedMinutes).toBe(180)
    expect(noOverlaps(result.blocks)).toBe(true)
  })

  it('never places anything before the earliest minute it is given', () => {
    const result = placeWeeklyPlan(plan([{ day: 3, minutes: 60 }]), [
      day({ notBeforeMinute: 13 * 60 }),
    ])
    expect(result.blocks).toHaveLength(1)
    expect(result.blocks[0]!.startMinute).toBe(13 * 60)
  })

  it('places around a busy interval instead of over it', () => {
    const result = placeWeeklyPlan(plan([{ day: 3, minutes: 60 }]), [
      day({ busy: [{ startMinute: 9 * 60, endMinute: 10 * 60 }] }),
    ])
    expect(result.blocks[0]!.startMinute).toBe(10 * 60)
    expect(noOverlaps(result.blocks)).toBe(true)
  })

  it('keeps the gap after a busy interval when one is asked for', () => {
    const result = placeWeeklyPlan(
      plan([{ day: 3, minutes: 60 }]),
      [day({ busy: [{ startMinute: 9 * 60, endMinute: 10 * 60 }] })],
      { gapMinutes: 10 },
    )
    expect(result.blocks[0]!.startMinute).toBe(10 * 60 + 10)
  })

  it('reports a day with no study hours as unavailable, not as a silent zero', () => {
    const result = placeWeeklyPlan(plan([{ day: 3, minutes: 60 }]), [
      day({ startMinute: 0, endMinute: 0 }),
    ])
    expect(result.blocks).toEqual([])
    expect(result.days[0]!.unavailable).toBe(true)
    expect(result.days[0]!.shortfallMinutes).toBe(60)
  })

  it('states a shortfall in minutes when the day cannot hold what the plan asks', () => {
    const result = placeWeeklyPlan(plan([{ day: 3, minutes: 90 }]), [
      day({ startMinute: 9 * 60, endMinute: 9 * 60 + 45 }),
    ])
    expect(result.days[0]!.requestedMinutes).toBe(90)
    expect(result.days[0]!.placedMinutes).toBe(45)
    expect(result.days[0]!.shortfallMinutes).toBe(45)
    expect(result.days[0]!.overCapacity).toBe(true)
    expect(result.totalShortfallMinutes).toBe(45)
  })

  it('places only the template blocks of that weekday', () => {
    const result = placeWeeklyPlan(
      plan([
        { day: 3, minutes: 30, label: 'Statistics' },
        { day: 4, minutes: 30, label: 'Calculus' },
      ]),
      [day()],
    )
    expect(result.blocks).toHaveLength(1)
    expect(result.blocks[0]!.label).toBe('Statistics')
  })

  it('keeps a null course id for a review block', () => {
    const result = placeWeeklyPlan(
      plan([{ day: 3, minutes: 20, courseId: null, label: 'Review' }]),
      [day()],
    )
    expect(result.blocks[0]!.courseId).toBeNull()
  })
})
