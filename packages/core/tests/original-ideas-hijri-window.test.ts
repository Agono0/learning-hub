import { describe, expect, it } from 'vitest'
import {
  HIJRI_METHODS,
  changeHijriMethod,
  confirmHijriMonthStart,
  convertHijri,
  createHijriAnchoredObject,
  gregorianToJdn,
  hijriToJdn,
  jdnToGregorian,
  scheduledAgainst,
} from '../src/original-ideas/hijri-window'

describe('OI-C1 Hijri-anchored deadlines (AC-05)', () => {
  it('stores a Hijri-named goal as a window with a method, never a point', () => {
    const goal = createHijriAnchoredObject('g1', { hy: 1448, hm: 9, hd: 1 }, 'local-sighting')
    expect(goal.windowStart < goal.windowEnd).toBe(true)
    expect(goal.methodId).toBe('local-sighting')
    expect(goal.confirmed).toBe(false)
    expect(goal.displayCalendar).toBe('hijri')
  })

  it('changing the method changes the window and keeps the old value in the log', () => {
    const goal = createHijriAnchoredObject('g1', { hy: 1448, hm: 9, hd: 1 }, 'local-sighting')
    const { object, changes } = changeHijriMethod(
      goal,
      'umm-al-qura-tabular',
      '2026-12-05T20:00:00.000Z',
    )
    expect(object.methodId).toBe('umm-al-qura-tabular')
    const methodChange = changes.find((c) => c.field === 'method')!
    expect(methodChange.oldValue).toBe('local-sighting')
    const windowChange = changes.find((c) => c.field === 'window')!
    expect(windowChange.oldValue).toEqual({
      windowStart: goal.windowStart,
      windowEnd: goal.windowEnd,
    })
  })

  it('confirming the month start collapses the window', () => {
    const goal = createHijriAnchoredObject('g1', { hy: 1448, hm: 9, hd: 1 }, 'local-sighting')
    const { object } = confirmHijriMonthStart(goal, '2027-02-18', '2027-02-17T22:00:00.000Z')
    expect(object.confirmed).toBe(true)
    expect(object.windowStart).toBe('2027-02-18')
    expect(object.windowEnd).toBe('2027-02-18')
  })

  it('schedules against the earliest candidate', () => {
    const goal = createHijriAnchoredObject('g1', { hy: 1448, hm: 9, hd: 1 }, 'local-sighting')
    expect(scheduledAgainst(goal)).toBe(goal.windowStart)
  })

  it('conversion returns ranked candidates with the method and notes', () => {
    const conversion = convertHijri(1448, 9, 1, 'umm-al-qura-tabular')
    expect(conversion.method.id).toBe('umm-al-qura-tabular')
    expect(conversion.candidates[0]!.rank).toBe(0)
    expect(conversion.notes.length).toBeGreaterThan(0)
    expect(HIJRI_METHODS['umm-al-qura-tabular'].approximate).toBe(true)
  })

  it('the tabular conversion round-trips against known anchors', () => {
    // JDN 2451545 is 2000-01-01 (Julian day at noon convention).
    expect(jdnToGregorian(2451545)).toEqual({ y: 2000, m: 1, d: 1 })
    expect(gregorianToJdn(2000, 1, 1)).toBe(2451545)
    // 1 Muharram 1446 fell in the first half of July 2024 under every method.
    const jdn = hijriToJdn(1446, 1, 1, HIJRI_METHODS['tabular-civil'])
    const day = jdnToGregorian(jdn)
    expect(day.y).toBe(2024)
    expect(day.m).toBe(7)
    expect(day.d).toBeGreaterThanOrEqual(1)
    expect(day.d).toBeLessThanOrEqual(15)
  })
})
