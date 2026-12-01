/** Extra time is applied by the system, stated in words, and never visible to another learner (LMS-169..171, 175). */
import { describe, expect, it } from 'vitest'
import {
  ACCOMMODATION_LIMITS,
  accommodationCountForOwner,
  accommodationVisibleTo,
  durationStatistic,
  exportCarriesAccommodation,
  extendedLimitSeconds,
  factorInWords,
  hasBannedTerm,
  learnerAccommodationLine,
  limitsArePaired,
  validateAccommodation,
  type Accommodation,
} from '../src/courses/accommodations'

const now = Date.UTC(2026, 0, 10, 9, 0, 0)
const row = (over: Partial<Accommodation> = {}): Accommodation => ({
  id: 'a1',
  courseId: 3,
  userId: 'sara',
  factor: { kind: 'percent', percent: 25 },
  reason: 'illness',
  note: 'internal note',
  grantedBy: 'teacher',
  grantedAt: now,
  withdrawnAt: null,
  hiddenByLearner: false,
  ...over,
})

describe('the extended limit', () => {
  it('is 1.25 times the base at 25 per cent, rounded once by the LMS-152 rule', () => {
    expect(extendedLimitSeconds(3600, { kind: 'percent', percent: 25 })).toBe(4500)
    expect(extendedLimitSeconds(600, { kind: 'percent', percent: 25 })).toBe(750)
    expect(extendedLimitSeconds(601, { kind: 'percent', percent: 25 })).toBe(751)
    expect(extendedLimitSeconds(3600, { kind: 'percent', percent: 50 })).toBe(5400)
    expect(extendedLimitSeconds(1800, { kind: 'minutes', minutes: 20 })).toBe(3000)
  })

  it('leaves the base alone without an accommodation', () => {
    expect(extendedLimitSeconds(3600, null)).toBe(3600)
  })

  it('refuses a factor outside the stated choices', () => {
    expect(
      validateAccommodation({ factor: { kind: 'percent', percent: 0 }, reason: 'illness' }),
    ).toEqual({ code: 'bad_factor' })
    expect(
      validateAccommodation({ factor: { kind: 'minutes', minutes: 500 }, reason: 'illness' }),
    ).toEqual({ code: 'bad_factor' })
    expect(validateAccommodation({ factor: { kind: 'percent', percent: 25 }, reason: '' })).toEqual(
      {
        code: 'reason_required',
      },
    )
  })
})

describe('what the learner is told', () => {
  it('states the factor in words and no reason code or note', () => {
    const line = learnerAccommodationLine(row(), { dateText: '10 January 2026' })!
    expect(line).toContain('a quarter more time')
    expect(line).toContain('course teacher')
    expect(line).not.toContain('illness')
    expect(line).not.toContain('internal note')
  })

  it('uses no medical term in either language', () => {
    expect(hasBannedTerm(learnerAccommodationLine(row(), { dateText: '10 January 2026' })!)).toBe(
      false,
    )
    expect(hasBannedTerm(learnerAccommodationLine(row(), { locale: 'ar' })!)).toBe(false)
    expect(factorInWords({ kind: 'percent', percent: 50 }, 'ar')).toBe('نصف وقت إضافي')
  })

  it('shows nothing when there is none, when withdrawn, or when hidden', () => {
    expect(learnerAccommodationLine(null)).toBeNull()
    expect(learnerAccommodationLine(row({ withdrawnAt: now }))).toBeNull()
    expect(learnerAccommodationLine(row({ hiddenByLearner: true }))).toBeNull()
  })
})

describe('privacy', () => {
  it('never shows one learner another learner row', () => {
    const viewer = { role: 'learner' as const, userId: 'omar', teachesCourse: false }
    expect(accommodationVisibleTo(viewer, row())).toBe(false)
    expect(accommodationVisibleTo({ ...viewer, userId: 'sara' }, row())).toBe(true)
    expect(
      accommodationVisibleTo({ role: 'teacher', userId: 't', teachesCourse: true }, row()),
    ).toBe(true)
    expect(
      accommodationVisibleTo({ role: 'teacher', userId: 't', teachesCourse: false }, row()),
    ).toBe(false)
  })

  it('gives the owner a count without identities', () => {
    const rows = [row(), row({ id: 'a2', userId: 'omar' }), row({ id: 'a3', withdrawnAt: now })]
    const count = accommodationCountForOwner({ role: 'owner' }, rows)
    expect(count).toBe(2)
    expect(accommodationCountForOwner({ role: 'teacher' }, rows)).toBeNull()
    expect(accommodationCountForOwner({ role: 'learner' }, rows)).toBeNull()
  })

  it('leaves accommodated runs out of a duration average and says so', () => {
    const stat = durationStatistic([
      { durationSeconds: 100, accommodated: false },
      { durationSeconds: 200, accommodated: false },
      { durationSeconds: 900, accommodated: true },
    ])
    expect(stat.averageSeconds).toBe(150)
    expect(stat.excluded).toBe(1)
    expect(stat.note).toContain('left out')
  })

  it('carries no accommodation field in a submission export', () => {
    expect(exportCarriesAccommodation()).toBe(false)
  })
})

describe('the limits statement', () => {
  it('pairs every limit with what the app does instead', () => {
    expect(ACCOMMODATION_LIMITS).toHaveLength(4)
    expect(limitsArePaired()).toBe(true)
  })
})
