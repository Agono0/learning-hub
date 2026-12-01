import { describe, expect, it } from 'vitest'
import {
  crossesMidnight,
  monthKeyFor,
  reportIsStale,
  secondsToDisplayMinutes,
  sessionLocalDate,
  totalDisplayMinutes,
} from '../src/focus/stats-rules'

describe('crossesMidnight (AMB-907 rule 2)', () => {
  it('counts a short session that runs past local midnight', () => {
    // Fifty minutes, and it still crossed: the duration test would miss this one.
    expect(
      crossesMidnight({
        localDate: '2026-03-01',
        startedAt: '2026-03-01T23:30:00+02:00',
        endedAt: '2026-03-02T00:20:00+02:00',
      }),
    ).toBe(true)
  })

  it('leaves a session inside one local day alone', () => {
    expect(
      crossesMidnight({
        localDate: '2026-03-01',
        startedAt: '2026-03-01T09:00:00+02:00',
        endedAt: '2026-03-01T23:59:00+02:00',
      }),
    ).toBe(false)
  })

  it('reads the offset it is given, not the UTC date', () => {
    // 22:30Z is 00:30 the next day in Cairo, so this crosses in the record's zone.
    expect(
      crossesMidnight({
        localDate: '2026-03-01',
        startedAt: '2026-03-01T23:30:00+02:00',
        endedAt: '2026-03-02T00:30:00+02:00',
      }),
    ).toBe(true)
    expect(
      crossesMidnight({
        localDate: '2026-03-01',
        startedAt: '2026-03-01T21:00:00Z',
        endedAt: '2026-03-01T22:30:00Z',
      }),
    ).toBe(false)
  })

  it('falls back to the duration when a timestamp carries no offset', () => {
    expect(
      crossesMidnight({
        localDate: '2026-03-01',
        startedAt: '2026-03-01T09:00:00Z',
        endedAt: '2026-03-01T10:00:00Z',
      }),
    ).toBe(false)
    expect(
      crossesMidnight({
        localDate: '2026-03-01',
        startedAt: '2026-03-01T09:00:00Z',
        endedAt: '2026-03-02T11:00:00Z',
      }),
    ).toBe(true)
  })
})

describe('sessionLocalDate (AMB-907 rule 1)', () => {
  it('prefers the stored local date', () => {
    expect(sessionLocalDate({ localDate: '2026-03-01', startedAt: '2026-02-28T22:00:00Z' })).toBe(
      '2026-03-01',
    )
  })

  it('derives it from the start offset when the record has none', () => {
    expect(sessionLocalDate({ startedAt: '2026-03-01T23:30:00+02:00' })).toBe('2026-03-01')
    expect(sessionLocalDate({ startedAt: '2026-03-01T23:30:00Z' })).toBeNull()
  })
})

describe('rounding (AMB-907 rule 5)', () => {
  it('sums stored seconds and rounds once', () => {
    // Three 40 second sessions: rounding each first would show 3 minutes.
    expect(totalDisplayMinutes([40, 40, 40])).toBe(2)
    expect(secondsToDisplayMinutes(40)).toBe(1)
  })

  it('handles an empty day and a whole hour', () => {
    expect(totalDisplayMinutes([])).toBe(0)
    expect(totalDisplayMinutes([1800, 1800])).toBe(60)
  })
})

describe('reportIsStale (AMB-907 rule 6)', () => {
  it('marks a report generated before the last correction', () => {
    expect(
      reportIsStale({
        generatedAt: '2026-03-02T10:00:00+02:00',
        lastCorrectionAt: '2026-03-02T11:00:00+02:00',
      }),
    ).toBe(true)
  })

  it('keeps a report generated after the last correction', () => {
    expect(
      reportIsStale({
        generatedAt: '2026-03-02T12:00:00+02:00',
        lastCorrectionAt: '2026-03-02T11:00:00+02:00',
      }),
    ).toBe(false)
    expect(reportIsStale({ generatedAt: '2026-03-02T12:00:00+02:00' })).toBe(false)
    expect(
      reportIsStale({ generatedAt: 'not a date', lastCorrectionAt: '2026-03-02T11:00:00+02:00' }),
    ).toBe(false)
  })
})

describe('month grouping (AMB-907 rule 4)', () => {
  it('groups by Gregorian month by default', () => {
    expect(monthKeyFor('2026-03-05')).toBe('2026-03')
  })

  it('lets another calendar change the grouping and not the day key', () => {
    const hijri = (key: string) => (key === '2026-03-05' ? '1447-09' : '1447-10')
    expect(monthKeyFor('2026-03-05', hijri)).toBe('1447-09')
    expect(
      sessionLocalDate({ localDate: '2026-03-05', startedAt: '2026-03-05T08:00:00+02:00' }),
    ).toBe('2026-03-05')
  })
})
