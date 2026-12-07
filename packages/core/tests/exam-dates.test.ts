import { describe, expect, it } from 'vitest'
import {
  dayKeyInZone,
  daysUntil,
  isIsoDayKey,
  isValidZone,
  isWallClock,
  periodFor,
  validateAcademicCalendar,
  validateExamDate,
  withCountdown,
  type AcademicCalendarDraft,
  type ExamDateDraft,
} from '../src/exam-dates'

const CAIRO = 'Africa/Cairo'
const NZ = 'Pacific/Auckland'

function examDate(over: Partial<ExamDateDraft> = {}): ExamDateDraft {
  return {
    title: 'Arabic paper 1',
    date: '2026-12-20',
    time: null,
    zoneId: null,
    profileId: null,
    workspaceId: null,
    notes: '',
    weight: 1,
    ...over,
  }
}

function calendar(over: Partial<AcademicCalendarDraft> = {}): AcademicCalendarDraft {
  return {
    nameEn: 'School year',
    nameAr: 'العام الدراسي',
    regionTag: 'any',
    sourceNote: 'Entered by hand.',
    periods: [
      { nameEn: 'Term 1', nameAr: 'الفصل الأول', startDate: '2026-09-01', endDate: '2026-12-31' },
      { nameEn: 'Term 2', nameAr: 'الفصل الثاني', startDate: '2027-01-15', endDate: '2027-06-01' },
    ],
    ...over,
  }
}

describe('zone-safe day keys (ARE-080 rule 1)', () => {
  it('an all-day exam date keeps its day in every zone', () => {
    // 2026-12-20 stored as a key renders 2026-12-20 in Cairo and Auckland alike.
    const date = examDate({ date: '2026-12-20' })
    expect(date.date).toBe('2026-12-20')
    // The comparison day moves with the zone, the exam day never does.
    const noonUtc = Date.parse('2026-12-19T12:00:00.000Z')
    expect(daysUntil(date.date, noonUtc, CAIRO)).toBe(1)
    // In Auckland it is already Dec 20 at that instant.
    expect(daysUntil(date.date, noonUtc, NZ)).toBe(0)
  })

  it('formats instants as day keys in the given zone', () => {
    // 23:30 UTC is 01:30 the next day in Cairo (UTC+2).
    expect(dayKeyInZone(Date.parse('2026-12-19T23:30:00.000Z'), CAIRO)).toBe('2026-12-20')
    expect(dayKeyInZone(Date.parse('2026-12-19T23:30:00.000Z'), 'UTC')).toBe('2026-12-19')
  })

  it('rejects zones the runtime cannot format in', () => {
    expect(isValidZone(CAIRO)).toBe(true)
    expect(isValidZone('Not/AZone')).toBe(false)
  })
})

describe('shape checks', () => {
  it('accepts real day keys and rejects lookalikes', () => {
    expect(isIsoDayKey('2026-02-28')).toBe(true)
    expect(isIsoDayKey('2026-02-30')).toBe(false)
    expect(isIsoDayKey('20-1-1')).toBe(false)
    expect(isIsoDayKey('2026/01/01')).toBe(false)
  })

  it('accepts HH:MM wall clocks only', () => {
    expect(isWallClock('09:30')).toBe(true)
    expect(isWallClock('24:00')).toBe(false)
    expect(isWallClock('9:30')).toBe(false)
  })
})

describe('countdown ordering (ARE-082 rule 1)', () => {
  it('orders dates ascending with per-exam days-left in the reader zone', () => {
    const now = Date.parse('2026-12-01T10:00:00.000Z')
    const rows = withCountdown(
      [
        examDate({ title: 'Later', date: '2026-12-20' }),
        examDate({ title: 'Sooner', date: '2026-12-05' }),
        examDate({ title: 'Gone', date: '2026-11-30' }),
      ],
      now,
      CAIRO,
    )
    expect(rows.map((r) => r.entry.title)).toEqual(['Gone', 'Sooner', 'Later'])
    expect(rows.map((r) => r.daysLeft)).toEqual([-1, 4, 19])
  })
})

describe('periods (ARE-081)', () => {
  it('finds the period containing a day', () => {
    const periods = calendar().periods
    expect(periodFor(periods, '2026-10-10')?.nameEn).toBe('Term 1')
    expect(periodFor(periods, '2027-01-01')).toBeNull()
  })
})

describe('validateExamDate', () => {
  it('accepts a plain date and a timed, zoned one', () => {
    expect(validateExamDate(examDate())).toEqual([])
    expect(validateExamDate(examDate({ time: '09:00', zoneId: CAIRO }))).toEqual([])
  })

  it('names each problem with its path', () => {
    const codes = validateExamDate(
      examDate({ title: ' ', date: '2026-13-01', time: '25:00', zoneId: 'X/Y', weight: -1 }),
    ).map((v) => `${v.path}:${v.code}`)
    expect(codes).toEqual([
      'title:title_missing',
      'date:date_invalid',
      'time:time_invalid',
      'zoneId:zone_unknown',
      'weight:weight_invalid',
    ])
  })
})

describe('the weight refusal', () => {
  it('carries the bounds its sentence names', () => {
    const [bad] = validateExamDate(examDate({ weight: -1 }))
    expect(bad).toMatchObject({ code: 'weight_invalid', details: { min: 0, max: 100 } })
  })
})

describe('validateAcademicCalendar (ARE-081)', () => {
  it('accepts two clean terms', () => {
    expect(validateAcademicCalendar(calendar())).toEqual([])
  })

  it('rejects overlapping periods', () => {
    const bad = calendar({
      periods: [
        { nameEn: 'A', nameAr: '', startDate: '2026-09-01', endDate: '2027-01-10' },
        { nameEn: 'B', nameAr: '', startDate: '2027-01-01', endDate: '2027-06-01' },
      ],
    })
    expect(validateAcademicCalendar(bad).map((v) => v.code)).toContain('period_overlap')
  })

  it('rejects an inverted period and a nameless calendar', () => {
    const bad = calendar({
      nameEn: ' ',
      nameAr: '',
      periods: [{ nameEn: 'A', nameAr: '', startDate: '2027-01-01', endDate: '2026-01-01' }],
    })
    const codes = validateAcademicCalendar(bad).map((v) => v.code)
    expect(codes).toContain('calendar_name_missing')
    expect(codes).toContain('period_inverted')
  })
})
