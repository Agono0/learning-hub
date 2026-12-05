import { describe, expect, it } from 'vitest'
import {
  addDayKeys,
  countdownTo,
  dayBoundsInZone,
  dayKeyInZone,
  dayLengthHours,
  dayLengthNote,
  distinctDayKeys,
  inQuietHours,
  instantAtWallClock,
  isValidZone,
  nearestZone,
  offsetMinutesAt,
  reminderInstant,
  resolveExam,
  switchReminderZone,
} from '../src/planning-zones/index'

describe('zone validation (PLN-270)', () => {
  it('accepts real zones and refuses made-up ones', () => {
    expect(isValidZone('Africa/Cairo')).toBe(true)
    expect(isValidZone('UTC')).toBe(true)
    expect(isValidZone('Mars/Olympus')).toBe(false)
    expect(isValidZone('')).toBe(false)
  })
  it('offers the nearest listed zone by name', () => {
    expect(nearestZone('Kairo')).toBe('Africa/Cairo')
    expect(nearestZone('london')).toBe('Europe/London')
    expect(nearestZone('Tokio')).toBe('Asia/Tokyo')
    expect(nearestZone('zzzzzzzz')).toBeNull()
    expect(nearestZone('  ')).toBeNull()
  })
})

describe('day keys in a named zone', () => {
  it('the same instant is a different day in Cairo and London', () => {
    const t = new Date('2026-06-15T23:30:00Z')
    expect(dayKeyInZone(t, 'Europe/London')).toBe('2026-06-16') // BST, +1
    expect(dayKeyInZone(t, 'UTC')).toBe('2026-06-15')
  })
  it('switching zone changes the displayed day and not the stored instant', () => {
    const stored = '2026-11-30T22:30:00.000Z'
    const cairo = dayKeyInZone(stored, 'Africa/Cairo') // +2 in winter
    const london = dayKeyInZone(stored, 'Europe/London') // +0 in winter
    expect(cairo).toBe('2026-12-01')
    expect(london).toBe('2026-11-30')
    expect(new Date(stored).toISOString()).toBe(stored)
  })
  it('offset follows DST', () => {
    expect(offsetMinutesAt('2026-01-15T12:00:00Z', 'Europe/London')).toBe(0)
    expect(offsetMinutesAt('2026-07-15T12:00:00Z', 'Europe/London')).toBe(60)
    expect(offsetMinutesAt('2026-07-15T12:00:00Z', 'Asia/Kolkata')).toBe(330)
  })
  it('adds day keys across month and year ends', () => {
    expect(addDayKeys('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDayKeys('2026-03-01', -1)).toBe('2026-02-28')
  })
})

describe('day length across DST (PLN-271)', () => {
  it('is 23 hours when clocks spring forward and 25 when they fall back', () => {
    expect(dayLengthHours('2026-03-29', 'Europe/London')).toBe(23)
    expect(dayLengthHours('2026-10-25', 'Europe/London')).toBe(25)
    expect(dayLengthHours('2026-03-30', 'Europe/London')).toBe(24)
  })
  it('notes only days that are not 24 hours', () => {
    expect(dayLengthNote('2026-03-29', 'Europe/London')).toBe(
      'This day is 23 hours long in Europe/London.',
    )
    expect(dayLengthNote('2026-06-01', 'Europe/London')).toBeNull()
    expect(dayLengthNote('2026-06-01', 'Africa/Cairo')).toBeNull()
  })
  it('a repeated hour does not make two streak days', () => {
    // Both 01:30 occurrences on 2026-10-25 in London (BST then GMT).
    const a = '2026-10-25T00:30:00Z'
    const b = '2026-10-25T01:30:00Z'
    expect(distinctDayKeys([a, b], 'Europe/London')).toEqual(['2026-10-25'])
  })
  it('one day key per calendar day either side of a westward flight', () => {
    // Records made in Cairo (+2) and then in New York (-5, winter) the same UTC night.
    const before = '2026-12-10T20:00:00Z'
    const after = '2026-12-11T03:00:00Z'
    expect(distinctDayKeys([before], 'Africa/Cairo')).toEqual(['2026-12-10'])
    expect(distinctDayKeys([after], 'America/New_York')).toEqual(['2026-12-10'])
    // Each record keeps the day key of the zone it was made in, so two days are not invented.
    expect(distinctDayKeys([before, after], 'America/New_York')).toEqual(['2026-12-10'])
  })
  it('bounds a normal day at exactly 24 hours apart', () => {
    const { start, end } = dayBoundsInZone('2026-11-30', 'Africa/Cairo')
    expect(end.getTime() - start.getTime()).toBe(86_400_000)
    expect(start.toISOString()).toBe('2026-11-29T22:00:00.000Z')
  })
})

describe('wall clock to instant', () => {
  it('resolves ordinary times', () => {
    expect(instantAtWallClock('Africa/Cairo', '2026-11-30', 8, 0).toISOString()).toBe(
      '2026-11-30T06:00:00.000Z',
    )
    expect(instantAtWallClock('Asia/Tokyo', '2026-11-30', 9, 30).toISOString()).toBe(
      '2026-11-30T00:30:00.000Z',
    )
  })
  it('a time in the spring-forward gap lands after the gap, never before', () => {
    // London 2026-03-29: 01:30 does not exist; clocks go 01:00 to 02:00.
    const t = instantAtWallClock('Europe/London', '2026-03-29', 1, 30)
    expect(t.toISOString()).toBe('2026-03-29T01:30:00.000Z') // 02:30 BST, shifted by the gap
    expect(t.getTime()).toBeGreaterThanOrEqual(Date.parse('2026-03-29T01:00:00Z'))
  })
})

describe('exam in another zone (PLN-272)', () => {
  it('Tokyo exam for a person in Cairo: one target instant and both displays', () => {
    const v = resolveExam(
      { date: '2026-12-15', time: '09:00', zone: 'Asia/Tokyo' },
      'Africa/Cairo',
    )!
    expect(v.instant.toISOString()).toBe('2026-12-15T00:00:00.000Z')
    expect(v.examLocal).toEqual({ date: '2026-12-15', time: '09:00', zone: 'Asia/Tokyo' })
    expect(v.planningLocal).toEqual({ date: '2026-12-15', time: '02:00', zone: 'Africa/Cairo' })
    expect(v.differentDay).toBe(false)
    expect(v.zoneStated).toBe(true)
    expect(v.lastStudyDay).toBe('2026-12-14')
  })
  it('flags a different day and moves the last study day with it', () => {
    const v = resolveExam(
      { date: '2026-12-15', time: '02:00', zone: 'Asia/Tokyo' },
      'America/New_York',
    )!
    expect(v.planningLocal.date).toBe('2026-12-14')
    expect(v.differentDay).toBe(true)
    expect(v.lastStudyDay).toBe('2026-12-13')
  })
  it('changing the planning zone does not move the exam instant', () => {
    const exam = { date: '2026-12-15', time: '09:00', zone: 'Asia/Tokyo' }
    const a = resolveExam(exam, 'Africa/Cairo')!
    const b = resolveExam(exam, 'Europe/London')!
    expect(a.instant.getTime()).toBe(b.instant.getTime())
  })
  it('an exam with no zone uses the planning zone and says it was not stated', () => {
    const v = resolveExam({ date: '2026-12-15', time: '09:00', zone: null }, 'Africa/Cairo')!
    expect(v.zoneStated).toBe(false)
    expect(v.examZone).toBe('Africa/Cairo')
  })
  it('refuses bad input', () => {
    expect(resolveExam({ date: '2026-12-15', time: '25:00', zone: 'UTC' }, 'UTC')).toBeNull()
    expect(resolveExam({ date: 'tomorrow', time: '09:00', zone: 'UTC' }, 'UTC')).toBeNull()
    expect(resolveExam({ date: '2026-12-15', time: '09:00', zone: 'Nope/Zone' }, 'UTC')).toBeNull()
  })
  it('counts down to the instant, not to a local midnight', () => {
    const t = new Date('2026-12-15T00:00:00Z')
    expect(countdownTo(t, new Date('2026-12-13T21:30:00Z'))).toEqual({
      days: 1,
      hours: 2,
      minutes: 30,
      past: false,
    })
    expect(countdownTo(t, new Date('2026-12-16T00:00:00Z')).past).toBe(true)
  })
})

describe('reminders across a zone change (PLN-273)', () => {
  it('08:00 in Cairo stays 08:00 in London and fires at the London instant', () => {
    const r = { time: '08:00', zone: 'Africa/Cairo' }
    const day = '2026-11-30'
    expect(reminderInstant(r, day)!.toISOString()).toBe('2026-11-30T06:00:00.000Z')
    const sw = switchReminderZone(r, 'Europe/London')!
    expect(sw.time).toBe('08:00')
    expect(reminderInstant(sw, day)!.toISOString()).toBe('2026-11-30T08:00:00.000Z')
  })
  it('refuses a bad zone and a bad time', () => {
    expect(switchReminderZone({ time: '08:00', zone: 'UTC' }, 'Nope/Zone')).toBeNull()
    expect(reminderInstant({ time: '8am', zone: 'UTC' }, '2026-11-30')).toBeNull()
  })
  it('quiet hours work over midnight in wall-clock terms', () => {
    expect(inQuietHours('23:30', '22:00', '07:00')).toBe(true)
    expect(inQuietHours('06:59', '22:00', '07:00')).toBe(true)
    expect(inQuietHours('07:00', '22:00', '07:00')).toBe(false)
    expect(inQuietHours('12:00', '22:00', '07:00')).toBe(false)
    expect(inQuietHours('12:00', '13:00', '14:00')).toBe(false)
    expect(inQuietHours('12:00', '08:00', '08:00')).toBe(false)
  })
})
