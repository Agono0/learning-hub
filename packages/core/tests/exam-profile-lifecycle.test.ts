/**
 * Pure rules for exam profile lifecycle (spec 24/01 ARE-018 from-attempt half,
 * ARE-019): what counts as a reference, when a hard delete is allowed, and the
 * draft a profile made from a sitting starts from. The draft itself is built by
 * `duplicate.ts` (one copy rule for both the duplicate and from-attempt paths),
 * so these cases go through that module rather than a second implementation.
 */
import { describe, expect, it } from 'vitest'
import {
  NO_PROFILE_REFERENCES,
  canHardDelete,
  profileReferenceBlockers,
  profileReferenceTotal,
  type ProfileReferenceCounts,
} from '../src/exam-profiles/lifecycle'
import { COPY_NAME_MAX, copyNames, draftFromSnapshot } from '../src/exam-profiles/duplicate'
import type { ExamProfileConfig } from '../src/exam-profiles/types'

const config: ExamProfileConfig = {
  timing: { totalMinutes: 30, allowPause: false, randomSectionOrder: false },
  scoring: {
    pointsPerQuestion: 1,
    negativeFraction: 0,
    partialCredit: 'none',
    sectionWeights: null,
    passFraction: 0.5,
    bands: [],
  },
  sections: [
    {
      id: 'mcq',
      nameEn: 'Multiple choice',
      nameAr: 'اختيار من متعدد',
      count: 2,
      minutes: null,
      mix: [{ type: 'mcq', weight: 1 }],
      lockOnLeave: false,
    },
  ],
} as ExamProfileConfig

const withCounts = (over: Partial<ProfileReferenceCounts>): ProfileReferenceCounts => ({
  ...NO_PROFILE_REFERENCES,
  ...over,
})

describe('reference rules (ARE-019)', () => {
  it('allows a hard delete only when every kind is zero', () => {
    expect(canHardDelete(NO_PROFILE_REFERENCES)).toBe(true)
    for (const key of ['attempts', 'packs', 'examDates', 'questions', 'passages'] as const) {
      expect(canHardDelete(withCounts({ [key]: 1 })), key).toBe(false)
    }
  })

  it('totals every kind and lists only the kinds that are in use', () => {
    const counts = withCounts({ attempts: 2, passages: 1 })
    expect(profileReferenceTotal(counts)).toBe(3)
    expect(profileReferenceBlockers(counts)).toEqual([
      { key: 'attempts', count: 2 },
      { key: 'passages', count: 1 },
    ])
    expect(profileReferenceBlockers(NO_PROFILE_REFERENCES)).toEqual([])
  })

  it('never lets a negative count unlock a delete', () => {
    expect(profileReferenceTotal(withCounts({ attempts: -1 }))).toBe(0)
  })
})

describe('from-attempt names (ARE-018)', () => {
  it('prefixes both languages with the sitting id', () => {
    expect(
      copyNames(
        { nameEn: 'Mock', nameAr: 'تجريبي' },
        { en: 'From attempt 42: ', ar: 'من المحاولة 42: ' },
      ),
    ).toEqual({ nameEn: 'From attempt 42: Mock', nameAr: 'من المحاولة 42: تجريبي' })
  })

  it('keeps each name within the length limit', () => {
    const long = 'x'.repeat(200)
    const names = copyNames(
      { nameEn: long, nameAr: long },
      { en: 'From attempt 1: ', ar: 'من المحاولة 1: ' },
    )
    expect(names.nameEn.length).toBe(COPY_NAME_MAX)
    expect(names.nameAr.length).toBe(COPY_NAME_MAX)
  })
})

describe('draft from a sitting (ARE-018 rule 2)', () => {
  const snapshot = JSON.stringify(config)
  const meta = {
    nameEn: 'From attempt 9: Mock',
    nameAr: 'من المحاولة 9: تجريبي',
    regionTag: 'eg',
    language: 'ar' as const,
    sourceNote: 'From sitting 9, profile version 3.',
  }

  it('deep-copies the sitting snapshot so later edits never reach the source', () => {
    const made = draftFromSnapshot(snapshot, meta)
    expect(made.ok).toBe(true)
    if (!made.ok) return
    expect(made.draft.config).toEqual(config)
    expect(made.draft.config).not.toBe(config)
    made.draft.config.timing.totalMinutes = 99
    expect(config.timing.totalMinutes).toBe(30)
  })

  it('carries the region, language, names and source note it was given', () => {
    const made = draftFromSnapshot(snapshot, meta)
    expect(made.ok).toBe(true)
    if (!made.ok) return
    expect(made.draft.regionTag).toBe('eg')
    expect(made.draft.language).toBe('ar')
    expect(made.draft.nameEn).toBe('From attempt 9: Mock')
    expect(made.draft.sourceNote).toBe('From sitting 9, profile version 3.')
  })
})
